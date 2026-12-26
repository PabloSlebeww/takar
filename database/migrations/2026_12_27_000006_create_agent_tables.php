<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agent_tasks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->unsignedInteger('nomor');
            $t->text('instruksi');
            $t->string('jenis', 20);
            $t->char('periode', 7)->nullable();
            $t->string('status', 10)->index();
            $t->text('hasil')->nullable();
            $t->text('galat')->nullable();
            $t->dateTime('mulai_at');
            $t->unsignedBigInteger('mulai_ms')->default(0);
            $t->boolean('diterapkan')->default(false);
            $t->dateTime('selesai_at')->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'nomor']);
        });

        Schema::create('agent_steps', function (Blueprint $t) {
            $t->id();
            $t->foreignId('agent_task_id')->constrained()->cascadeOnDelete();
            $t->unsignedSmallInteger('urutan');
            $t->string('tool', 40);
            $t->string('judul');
            $t->json('input_json');
            $t->json('output_json');
            $t->text('ringkas');
            $t->string('status', 10)->default('ok');
            $t->text('error')->nullable();
            $t->unsignedInteger('durasi_ms')->default(0);
            $t->unique(['agent_task_id', 'urutan']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agent_steps');
        Schema::dropIfExists('agent_tasks');
    }
};
