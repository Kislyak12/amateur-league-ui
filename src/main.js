import './style.css';
import { api, getSavedServerUrl, saveServerUrl } from './api.js';

const serverInput = document.getElementById('server-url');
const saveServerBtn = document.getElementById('save-server-btn');
const statusBadge = document.getElementById('connection-status');
const errorBanner = document.getElementById('error-banner');

const teamForm = document.getElementById('team-form');
const teamsList = document.getElementById('teams-list');
const matchForm = document.getElementById('match-form');
const matchesList = document.getElementById('matches-list');
const homeSelect = document.getElementById('home-team');
const awaySelect = document.getElementById('away-team');
const standingsBody = document.getElementById('standings-body');

let currentServerUrl = getSavedServerUrl();
serverInput.value = currentServerUrl;

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove('hidden');
}

function clearError() {
  errorBanner.textContent = '';
  errorBanner.classList.add('hidden');
}

async function refreshAll() {
  clearError();
  try {
    await api.checkHealth(currentServerUrl);
    statusBadge.textContent = 'Подключено';
    statusBadge.className = 'status ok';

    const [teams, matches, standings] = await Promise.all([
      api.getTeams(currentServerUrl),
      api.getMatches(currentServerUrl),
      api.getStandings(currentServerUrl)
    ]);

    renderTeams(teams);
    renderMatches(matches, teams);
    renderStandings(standings);
  } catch (err) {
    statusBadge.textContent = 'Ошибка соединения';
    statusBadge.className = 'status err';
    showError(`Не удалось связаться с сервером (${currentServerUrl}): ${err.message}`);
  }
}

function renderTeams(teams) {
  teamsList.innerHTML = '';
  homeSelect.innerHTML = '';
  awaySelect.innerHTML = '';

  teams.forEach((team) => {
    const li = document.createElement('li');
    li.innerHTML = `<span><strong>${team.name}</strong> ${team.city ? `(${team.city})` : ''}</span>`;
    const delBtn = document.createElement('button');
    delBtn.textContent = 'Удалить';
    delBtn.className = 'del-btn';
    delBtn.onclick = async () => {
      try {
        await api.deleteTeam(currentServerUrl, team.id);
        await refreshAll();
      } catch (err) {
        showError(err.message);
      }
    };
    li.appendChild(delBtn);
    teamsList.appendChild(li);

    const opt1 = new Option(team.name, team.id);
    const opt2 = new Option(team.name, team.id);
    homeSelect.add(opt1);
    awaySelect.add(opt2);
  });
}

function renderMatches(matches, teams) {
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t.name]));
  matchesList.innerHTML = '';
  matches.forEach((m) => {
    const li = document.createElement('li');
    const homeName = teamMap[m.home_team_id] || `#${m.home_team_id}`;
    const awayName = teamMap[m.away_team_id] || `#${m.away_team_id}`;
    li.textContent = `${homeName} ${m.home_goals} : ${m.away_goals} ${awayName}`;
    matchesList.appendChild(li);
  });
}

function renderStandings(rows) {
  standingsBody.innerHTML = '';
  rows.forEach((r) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.position}</td>
      <td>${r.team_name}</td>
      <td>${r.played}</td>
      <td>${r.wins}</td>
      <td>${r.draws}</td>
      <td>${r.losses}</td>
      <td>${r.goals_for}</td>
      <td>${r.goals_against}</td>
      <td>${r.goal_diff > 0 ? `+${r.goal_diff}` : r.goal_diff}</td>
      <td><strong>${r.points}</strong></td>
    `;
    standingsBody.appendChild(tr);
  });
}

saveServerBtn.addEventListener('click', () => {
  currentServerUrl = saveServerUrl(serverInput.value);
  serverInput.value = currentServerUrl;
  refreshAll();
});

teamForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError();
  const name = document.getElementById('team-name').value.trim();
  const city = document.getElementById('team-city').value.trim() || null;
  try {
    await api.createTeam(currentServerUrl, { name, city });
    teamForm.reset();
    await refreshAll();
  } catch (err) {
    showError(err.message);
  }
});

matchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError();
  const payload = {
    home_team_id: Number(homeSelect.value),
    away_team_id: Number(awaySelect.value),
    home_goals: Number(document.getElementById('home-goals').value),
    away_goals: Number(document.getElementById('away-goals').value)
  };
  try {
    await api.createMatch(currentServerUrl, payload);
    await refreshAll();
  } catch (err) {
    showError(err.message);
  }
});

refreshAll();
