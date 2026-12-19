<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    // The AI behind the Craft Coach chat (Student\CoachController).
    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        'model' => env('GEMINI_MODEL', 'gemini-3.8-flash'),
        // Asked when the first model is busy or does not answer.
        'fallback_model' => env('GEMINI_FALLBACK_MODEL', 'gemini-3.5-flash-lite'),
    ],

    // Card payments for paid courses (Student\PaymentController).
    'stripe' => [
        'secret' => env('STRIPE_SECRET_KEY'),
        // The currency Stripe charges in. The prices are in JOD; when the Stripe
        // account cannot charge in JOD they are converted with jod_rate
        // (1 JOD = 1.41 USD, a fixed exchange rate).
        'currency' => strtolower(env('STRIPE_CURRENCY', 'usd')),
        'jod_rate' => (float) env('STRIPE_JOD_RATE', 1.41),
        // Where Stripe sends the student back to after paying.
        'frontend_url' => rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
