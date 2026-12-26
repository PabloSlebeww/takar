<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AgentTask extends Model
{
    protected $table = 'agent_tasks';

    protected $guarded = [];

    public function steps()
    {
        return $this->hasMany(AgentStep::class)->orderBy('urutan');
    }
}
