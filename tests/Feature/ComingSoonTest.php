<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests can view the jobshop coming soon page', function () {
    $response = $this->get('/');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('ComingSoon') // Change to your Vue page path, e.g. 'Welcome' or 'Jobshop/ComingSoon'
    );
});

test('authenticated users can also view the jobshop coming soon page', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get('/');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('ComingSoon')
    );
});

test('coming soon page rejects non-GET requests', function () {
    $this->post('/')->assertMethodNotAllowed();
    $this->put('/')->assertMethodNotAllowed();
    $this->delete('/')->assertMethodNotAllowed();
});
