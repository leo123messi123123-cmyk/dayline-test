<?php

return [
    'mode' => env('NEWS_MODE', 'live'),
    'sources' => [
        'habr' => ['name' => 'Хабр', 'topic' => 'tech', 'lang' => 'ru', 'host' => 'habr.com', 'url' => 'https://habr.com/ru/rss/news/'],
        'nplus' => ['name' => 'N + 1', 'topic' => 'science', 'lang' => 'ru', 'host' => 'nplus1.ru', 'image_host' => 'minio.nplus1.ru', 'url' => 'https://nplus1.ru/rss'],
        'guardian' => ['name' => 'The Guardian', 'topic' => 'nature', 'lang' => 'en', 'host' => 'www.theguardian.com', 'image_host' => 'i.guim.co.uk', 'url' => 'https://www.theguardian.com/uk/environment/rss'],
        'culture' => ['name' => 'The Guardian', 'topic' => 'culture', 'lang' => 'en', 'host' => 'www.theguardian.com', 'image_host' => 'i.guim.co.uk', 'url' => 'https://www.theguardian.com/uk/culture/rss'],
        'sport' => ['name' => 'The Guardian', 'topic' => 'sport', 'lang' => 'en', 'host' => 'www.theguardian.com', 'image_host' => 'i.guim.co.uk', 'url' => 'https://www.theguardian.com/uk/sport/rss'],
    ],
];
