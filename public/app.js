const state = {
  tickets: [],
  metrics: null,
  filters: {
    search: "",
    status: "Todos",
    priority: "Todas",
    team: "Todas"
  }
};

const demoTickets = [
  {
    title: "Erro ao iniciar sessão",
    requester: "Marta Silva",
    team: "Suporte",
    status: "Aberto",
    priority: "Alta",
    category: "Acesso",
    dueDate: "2026-06-28",
    description: "A utilizadora recebe uma mensagem de erro ao tentar entrar na plataforma."
  },
  {
    title: "Pedido de alteração de dados",
    requester: "João Martins",
    team: "Operações",
    status: "Em progresso",
    priority: "Média",
    category: "Dados",
    dueDate: "2026-07-02",
    description: "Atualizar dados de contacto associados ao perfil do cliente."
  },
  {
    title: "Página de relatório lenta",
    requester: "Ana Costa",
    team: "Desenvolvimento",
    status: "Pendente",
    priority: "Baixa",
    category: "Performance",
    dueDate: "2026-07-05",
    description: "A página de relatórios demora demasiado tempo a carregar quando há muitos registos."
  }
];

const elements = {
  metrics: document.querySelector("#metrics"),
  ticketList: document.querySelector("#ticketList"),
  resultCount: document.querySelector("#resultCount"),
  searchInput: document.querySelector("#searchInput"),
  statusFilter: document.querySelector("#statusFilter"),
  priorityFilter: document.querySelector("#priorityFilter"),
  teamFilter: document.querySelector("#teamFilter"),
  newTicketButton: document.querySelector("#newTicketButton"),
  refreshButton: document.querySelector("#refreshButton"),
  seedButton: document.querySelector("#seedButton"),
  dialog: document.querySelector("#ticketDialog"),
  form: document.querySelector("#ticketForm"),
  dialogTitle: document.querySelector("#dialogTitle"),
  formError: document.querySelector("#formError"),
  ticketId: document.querySelector("#ticketId"),
  titleInput: document.querySelector("#titleInput"),
  requesterInput: document.querySelector("#requesterInput"),
  teamInput: document.querySelector("#teamInput"),
  statusInput: document.querySelector("#statusInput"),
  priorityInput: document.querySelector("#priorityInput"),
  categoryInput: document.querySelector("#categoryInput"),
  dueDateInput: document.querySelector("#dueDateInput"),
  descriptionInput: document.querySelector("#descriptionInput")
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    },
    ...options
  });

  const payload = await response.json();

  if (!response.ok) {
    const details = payload.details?.join(" ") || payload.error || "Erro inesperado.";
    throw new Error(details);
  }

  return payload;
}

async function loadData() {
  const [tickets, metrics] = await Promise.all([
    api("/api/tickets"),
    api("/api/metrics")
  ]);

  state.tickets = tickets;
  state.metrics = metrics;
  render();
}

function getFilteredTickets() {
  return state.tickets.filter((ticket) => {
    const haystack = `${ticket.title} ${ticket.requester} ${ticket.category}`.toLowerCase();
    const matchesSearch = haystack.includes(state.filters.search.toLowerCase());
    const matchesStatus = state.filters.status === "Todos" || ticket.status === state.filters.status;
    const matchesPriority =
      state.filters.priority === "Todas" || ticket.priority === state.filters.priority;
    const matchesTeam = state.filters.team === "Todas" || ticket.team === state.filters.team;

    return matchesSearch && matchesStatus && matchesPriority && matchesTeam;
  });
}

function renderMetrics() {
  const metrics = state.metrics || { total: 0, open: 0, critical: 0, resolved: 0 };
  const items = [
    ["Total", metrics.total],
    ["Abertos", metrics.open],
    ["Críticos", metrics.critical],
    ["Resolvidos", metrics.resolved]
  ];

  elements.metrics.innerHTML = items
    .map(
      ([label, value]) => `
        <article class="metric">
          <span>${label}</span>
          <strong>${value}</strong>
        </article>
      `
    )
    .join("");
}

function renderTickets() {
  const tickets = getFilteredTickets();
  elements.resultCount.textContent = `${tickets.length} resultado${tickets.length === 1 ? "" : "s"}`;

  if (!tickets.length) {
    elements.ticketList.innerHTML = '<p class="empty-state">Não há tickets para estes filtros.</p>';
    return;
  }

  elements.ticketList.innerHTML = tickets.map(renderTicket).join("");
}

function renderTicket(ticket) {
  return `
    <article class="ticket">
      <div>
        <h3>${escapeHtml(ticket.title)}</h3>
        <p>${escapeHtml(ticket.description || "Sem descrição.")}</p>
        <div class="ticket-meta">
          <span class="pill status-${ticket.status.replaceAll(" ", "-")}">${ticket.status}</span>
          <span class="pill priority-${ticket.priority}">${ticket.priority}</span>
          <span class="pill">${ticket.team}</span>
          <span class="pill">${ticket.category}</span>
          <span class="pill">Até ${formatDate(ticket.dueDate)}</span>
          <span class="pill">${ticket.id}</span>
        </div>
      </div>
      <div class="ticket-actions">
        <button data-action="edit" data-id="${ticket.id}">Editar</button>
        <button data-action="resolve" data-id="${ticket.id}">Resolver</button>
        <button data-action="delete" data-id="${ticket.id}">Apagar</button>
      </div>
    </article>
  `;
}

function render() {
  renderMetrics();
  renderTickets();
}

function openTicketDialog(ticket = null) {
  elements.form.reset();
  elements.formError.textContent = "";
  elements.dialogTitle.textContent = ticket ? "Editar ticket" : "Novo ticket";
  elements.ticketId.value = ticket?.id || "";
  elements.titleInput.value = ticket?.title || "";
  elements.requesterInput.value = ticket?.requester || "";
  elements.teamInput.value = ticket?.team || "Suporte";
  elements.statusInput.value = ticket?.status || "Aberto";
  elements.priorityInput.value = ticket?.priority || "Média";
  elements.categoryInput.value = ticket?.category || "Geral";
  elements.dueDateInput.value = ticket?.dueDate || "";
  elements.descriptionInput.value = ticket?.description || "";
  elements.dialog.showModal();
}

function getFormData() {
  return {
    title: elements.titleInput.value,
    requester: elements.requesterInput.value,
    team: elements.teamInput.value,
    status: elements.statusInput.value,
    priority: elements.priorityInput.value,
    category: elements.categoryInput.value,
    dueDate: elements.dueDateInput.value,
    description: elements.descriptionInput.value
  };
}

async function handleFormSubmit(event) {
  event.preventDefault();
  elements.formError.textContent = "";

  try {
    const id = elements.ticketId.value;
    const method = id ? "PATCH" : "POST";
    const path = id ? `/api/tickets/${id}` : "/api/tickets";

    await api(path, {
      method,
      body: JSON.stringify(getFormData())
    });

    elements.dialog.close();
    await loadData();
  } catch (error) {
    elements.formError.textContent = error.message;
  }
}

async function handleTicketAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const ticket = state.tickets.find((item) => item.id === button.dataset.id);
  if (!ticket) return;

  if (button.dataset.action === "edit") {
    openTicketDialog(ticket);
    return;
  }

  if (button.dataset.action === "resolve") {
    await api(`/api/tickets/${ticket.id}`, {
      method: "PATCH",
      body: JSON.stringify({ ...ticket, status: "Resolvido" })
    });
    await loadData();
    return;
  }

  if (button.dataset.action === "delete") {
    await api(`/api/tickets/${ticket.id}`, { method: "DELETE" });
    await loadData();
  }
}

async function resetDemoData() {
  const current = [...state.tickets];
  await Promise.all(current.map((ticket) => api(`/api/tickets/${ticket.id}`, { method: "DELETE" })));

  for (const ticket of demoTickets) {
    await api("/api/tickets", {
      method: "POST",
      body: JSON.stringify(ticket)
    });
  }

  await loadData();
}

function updateFilter(key, value) {
  state.filters[key] = value;
  renderTickets();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(value));
}

elements.searchInput.addEventListener("input", (event) => updateFilter("search", event.target.value));
elements.statusFilter.addEventListener("change", (event) => updateFilter("status", event.target.value));
elements.priorityFilter.addEventListener("change", (event) =>
  updateFilter("priority", event.target.value)
);
elements.teamFilter.addEventListener("change", (event) => updateFilter("team", event.target.value));
elements.newTicketButton.addEventListener("click", () => openTicketDialog());
elements.refreshButton.addEventListener("click", loadData);
elements.seedButton.addEventListener("click", resetDemoData);
elements.ticketList.addEventListener("click", handleTicketAction);
elements.form.addEventListener("submit", handleFormSubmit);

loadData().catch((error) => {
  elements.ticketList.innerHTML = `<p class="empty-state">${escapeHtml(error.message)}</p>`;
});
