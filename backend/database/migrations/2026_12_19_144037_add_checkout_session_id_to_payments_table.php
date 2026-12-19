<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The Stripe Checkout session a payment belongs to. One session pays for
     * every course of the cart, so several payments can share it.
     */
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('checkout_session_id')->nullable()->index()->after('transaction_id');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['checkout_session_id']);
            $table->dropColumn('checkout_session_id');
        });
    }
};
