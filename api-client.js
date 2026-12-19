window.EchoesAPI = {
  async listDebates() {
    const res = await fetch('/api/debates');
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao buscar debates');
    return data.debates || [];
  },

  async createDebate(debate) {
    const res = await fetch('/api/debates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(debate),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao criar debate');
    return data.debate;
  },

  async updateDebate(debate) {
    const res = await fetch('/api/debates', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(debate),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao atualizar debate');
    return data.debate;
  },

  async listRuns(debateId = '') {
    const url = debateId ? `/api/runs?debate_id=${encodeURIComponent(debateId)}` : '/api/runs';
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao buscar runs');
    return data.runs || [];
  },

  async createRun(run) {
    const res = await fetch('/api/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(run),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao salvar run');
    return data.run;
  },

  async listCanon() {
    const res = await fetch('/api/canon');
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao buscar cânone');
    return data.versions || [];
  },

  async publishCanon(entry) {
    const res = await fetch('/api/canon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao publicar cânone');
    return data.canon;
  }
};
