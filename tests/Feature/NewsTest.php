<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class NewsTest extends TestCase
{
    public function test_archive_uses_original_links_without_making_requests(): void
    {
        config(['news.mode' => 'snapshot']);
        Http::preventStrayRequests();

        $response = $this->getJson('/api/news')
            ->assertOk()
            ->assertJsonPath('mode', 'snapshot')
            ->assertJsonPath('sources.0.state', 'snapshot')
            ->assertJsonPath('articles.0.origin', 'snapshot');

        $this->assertStringStartsWith('https://habr.com/', $response->json('articles.0.url'));
        Http::assertNothingSent();
    }

    public function test_a_failed_source_does_not_remove_live_articles(): void
    {
        config(['news.mode' => 'live']);
        Http::preventStrayRequests();
        Http::fake([
            'habr.com/*' => Http::response($this->rss(), 200),
            'nplus1.ru/*' => Http::failedConnection(),
            'www.theguardian.com/*' => Http::response('<p>Broken feed</p>', 200),
        ]);

        $response = $this->getJson('/api/news')
            ->assertOk()
            ->assertJsonPath('sources.0.state', 'live')
            ->assertJsonPath('sources.1.state', 'snapshot')
            ->assertJsonPath('sources.2.state', 'snapshot');

        $this->assertSame(
            ['https://habr.com/ru/news/123/'],
            array_values(array_column(array_filter($response->json('articles'), fn ($article) => $article['origin'] === 'live'), 'url')),
        );
    }

    public function test_last_successful_fetch_is_used_when_recent_cache_expires(): void
    {
        config(['news.mode' => 'live']);
        Http::preventStrayRequests();
        Http::fake([
            'habr.com/*' => Http::sequence()->push($this->rss(), 200)->pushStatus(503),
            '*' => Http::response('', 503),
        ]);

        $this->getJson('/api/news')->assertJsonPath('sources.0.state', 'live');
        $this->travel(11)->minutes();

        $this->getJson('/api/news')->assertOk()
            ->assertJsonPath('sources.0.state', 'cached')
            ->assertJsonPath('articles.0.origin', 'cached')
            ->assertJsonPath('articles.0.title', 'Пример публикации для теста')
            ->assertJsonPath('sources.1.state', 'snapshot');
    }

    private function rss(): string
    {
        return <<<'XML'
            <rss version="2.0"><channel>
              <item><title>Пример публикации для теста</title><link>https://habr.com/ru/news/123/?utm_source=test</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate></item>
              <item><title>Повтор того же адреса</title><link>https://habr.com/ru/news/123/?from=feed</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate></item>
              <item><title>Посторонний домен</title><link>https://example.com/post</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate></item>
            </channel></rss>
            XML;
    }
}
