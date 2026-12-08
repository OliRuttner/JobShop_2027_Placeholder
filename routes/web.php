<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('ComingSoon');
})->name('home');

Route::get('/dashboard', function () {
    return Inertia::render('ComingSoon');
})->middleware(['auth', 'verified'])->name('dashboard');

require __DIR__.'/settings.php';

Route::fallback(fn () => Inertia::render('ComingSoon'));
