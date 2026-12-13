import { api } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';

export async function renderNewRepo(el) {
  el.innerHTML = `
    <div class="gh-container mt-3" style="max-width:720px">
      <h2>${icon('repo', 18)} Create a new repository</h2>
      <p class="text-muted text-small mt-2 mb-3">A repository contains all project files, including the revision history.</p>
      <form id="new-repo-form" class="gh-card">
        <div class="gh-card-body">
          <label class="text-small"><strong>Repository name *</strong></label>
          <input class="input w-full mt-2 mb-3" id="nr-name" placeholder="my-awesome-repo" required />
          <label class="text-small"><strong>Description</strong> (optional)</label>
          <input class="input w-full mt-2 mb-3" id="nr-desc" placeholder="Short description of your repository" />
          <div class="flex gap-3 mb-3">
            <div style="flex:1">
              <label class="text-small"><strong>Visibility</strong></label>
              <select class="select w-full mt-2" id="nr-vis">
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div style="flex:1">
              <label class="text-small"><strong>Primary language</strong></label>
              <select class="select w-full mt-2" id="nr-lang">
                <option>JavaScript</option><option>TypeScript</option><option>Python</option>
                <option>C</option><option>Rust</option><option>Verilog</option><option>Go</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary" type="submit">Create repository</button>
        </div>
      </form>
    </div>
  `;

  el.querySelector('#new-repo-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const repo = await api('/api/repos', {
        method: 'POST',
        body: {
          name: el.querySelector('#nr-name').value.trim(),
          description: el.querySelector('#nr-desc').value.trim(),
          visibility: el.querySelector('#nr-vis').value,
          language: el.querySelector('#nr-lang').value
        }
      });
      toast(`Created ${repo.fullName}`, 'success');
      window.location.hash = `#/${repo.owner}/${repo.name}`;
    } catch (err) { toast(err.message, 'error'); }
  });
}
