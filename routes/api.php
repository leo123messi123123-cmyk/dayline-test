<?php

use App\News\FeedService;
use Illuminate\Support\Facades\Route;

Route::get('/news', fn (FeedService $feed) => response()->json($feed->read()));
