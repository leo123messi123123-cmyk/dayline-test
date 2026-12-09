<?php

namespace App\News;

use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use SimpleXMLElement;

class FeedService
{
    private const LIMIT = 12;

    public function read(): array
    {
        $sources = config('news.sources');
        $demo = config('news.mode') === 'snapshot';
        $snapshot = json_decode(file_get_contents(resource_path('data/news-snapshot.json')), true, flags: JSON_THROW_ON_ERROR);
        $recent = [];

        foreach ($sources as $id => $source) {
            $recent[$id] = $demo ? null : Cache::get("rss:v1:{$id}:recent");
        }

        $missing = $demo ? [] : array_keys(array_filter($recent, static fn ($value) => $value === null));
        $responses = $missing === [] ? [] : Http::pool(function (Pool $pool) use ($missing, $sources) {
            return array_map(static fn ($id) => $pool->as($id)
                ->accept('application/rss+xml, application/xml, text/xml')
                ->withHeaders(['User-Agent' => 'Dayline RSS reader/1.0'])
                ->withoutRedirecting()
                ->connectTimeout(6)
                ->timeout(9)
                ->get($sources[$id]['url']), $missing);
        }, concurrency: count($missing));

        $articles = [];
        $status = [];
        foreach ($sources as $id => $source) {
            $feed = $recent[$id];
            $response = $responses[$id] ?? null;
            if ($feed === null && $response instanceof Response && $response->successful()) {
                $items = $this->parse($response->body(), $source);
                if ($items !== []) {
                    $feed = ['articles' => $items, 'fetchedAt' => now()->toIso8601String()];
                    Cache::put("rss:v1:{$id}:recent", $feed, now()->addMinutes(10));
                    Cache::put("rss:v1:{$id}:last", $feed, now()->addDays(7));
                }
            }

            $state = 'live';
            if ($feed === null && ! $demo) {
                $feed = Cache::get("rss:v1:{$id}:last");
                $state = 'cached';
            }

            if ($feed === null) {
                $items = $snapshot['sources'][$id] ?? [];
                $feed = ['articles' => $items, 'fetchedAt' => $items === [] ? null : $snapshot['capturedAt']];
                $state = $items === [] ? 'unavailable' : 'snapshot';
            }

            foreach ($feed['articles'] as $article) {
                // A fresh item wins if two feeds contain the same URL.
                if (! isset($articles[$article['id']]) || ($state === 'live' && $articles[$article['id']]['origin'] !== 'live')) {
                    $articles[$article['id']] = $article + ['origin' => $state];
                }
            }
            $status[] = ['id' => $id, 'name' => $source['name'], 'topic' => $source['topic'], 'state' => $state, 'fetchedAt' => $feed['fetchedAt']];
        }

        return ['articles' => array_values($articles), 'sources' => $status, 'mode' => $demo ? 'snapshot' : 'live'];
    }

    private function parse(string $body, array $source): array
    {
        if (strlen($body) > 2_000_000 || stripos($body, '<!DOCTYPE') !== false) {
            return [];
        }

        $xml = @simplexml_load_string($body, options: LIBXML_NONET | LIBXML_NOCDATA);
        if ($xml === false || ! isset($xml->channel)) {
            return [];
        }

        $articles = [];
        foreach ($xml->channel->item as $item) {
            $url = trim((string) $item->link);
            $parts = parse_url($url);
            $title = trim(html_entity_decode(strip_tags((string) $item->title), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            $timestamp = strtotime((string) $item->pubDate);
            if (! filter_var($url, FILTER_VALIDATE_URL) || ($parts['scheme'] ?? '') !== 'https'
                || ($parts['host'] ?? '') !== $source['host'] || isset($parts['user']) || isset($parts['pass'])
                || isset($parts['port']) || $title === '' || $timestamp === false) {
                continue;
            }

            $url = 'https://'.$source['host'].($parts['path'] ?? '/');
            $id = hash('sha256', $url);
            $articles[$id] ??= [
                'id' => $id, 'title' => mb_substr($title, 0, 360), 'url' => $url,
                'source' => $source['name'], 'topic' => $source['topic'], 'lang' => $source['lang'],
                'publishedAt' => gmdate(DATE_ATOM, $timestamp),
                'imageUrl' => $this->imageUrl($item, $source['image_host'] ?? null),
            ];

            if (count($articles) === self::LIMIT) {
                break;
            }
        }

        return array_values($articles);
    }

    private function imageUrl(SimpleXMLElement $item, ?string $host): ?string
    {
        if ($host === null) {
            return null;
        }

        $candidates = [];
        foreach ($item->children('http://search.yahoo.com/mrss/')->content as $media) {
            $attributes = $media->attributes();
            $candidates[] = [(string) $attributes['url'], (string) $attributes['type'], (int) $attributes['width']];
        }
        foreach ($item->enclosure as $media) {
            $type = (string) $media['type'];
            if (str_starts_with($type, 'image/')) {
                $candidates[] = [(string) $media['url'], $type, 0];
            }
        }

        $best = null;
        $bestDistance = PHP_INT_MAX;
        foreach ($candidates as [$url, $type, $width]) {
            $parts = parse_url($url);
            if (! filter_var($url, FILTER_VALIDATE_URL) || ($parts['scheme'] ?? '') !== 'https'
                || ($parts['host'] ?? '') !== $host || isset($parts['user']) || isset($parts['pass'])
                || isset($parts['port']) || ($type !== '' && ! str_starts_with($type, 'image/'))) {
                continue;
            }

            $distance = $width > 0 ? abs($width - 700) : 1_000;
            if ($distance < $bestDistance) {
                $best = $url;
                $bestDistance = $distance;
            }
        }

        return $best;
    }
}
