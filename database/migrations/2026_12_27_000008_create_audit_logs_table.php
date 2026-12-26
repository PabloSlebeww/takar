<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('agent_task_id')->nullable()->constrained()->nullOnDelete();
            $t->dateTime('waktu');
            $t->string('pelaku', 10);
            $t->string('aksi', 40);
            $t->text('kalimat');
            $t->string('subjek_jenis', 20);
            $t->string('subjek_id', 40)->nullable();
            $t->string('subjek_label');
            $t->json('rincian');
            $t->timestamp('created_at')->nullable();
            $t->index(['user_id', 'waktu']);
            $t->index(['subjek_jenis', 'subjek_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
