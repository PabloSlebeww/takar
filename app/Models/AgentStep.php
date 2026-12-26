<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AgentStep extends Model
{
    protected $table = 'agent_steps';

    protected $guarded = [];

    public $timestamps = false;

    protected $casts = ['input_json' => 'array', 'output_json' => 'array'];
}
