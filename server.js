import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(root, "public");
const dataDir = join(root, "data");
const dataFile = join(dataDir, "tickets.json");
const envPort = globalThis.process?.env?.PORT;
const port = Number(envPort || 4210);

const allowedStatus = ["Aberto", "Em progresso", "Pendente", "Resolvido"];
const allowedPriority = ["Baixa", "Média", "Alta", "Crítica"];
const allowedTeams = ["Suporte", "Operações", "Desenvolvimento", "Produto"];

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

async function readTickets() {
  if (!existsSync(dataFile)) {
    await mkdir(dataDir, { recursive: true });
    await writeFile(dataFile, "[]", "utf8");
  }

  const raw = await readFile(dataFile, "utf8");
  return JSON.parse(raw);
}

async function writeTickets(tickets) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(tickets, null, 2), "utf8");
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendError(res, statusCode, message, details = []) {
  sendJson(res, statusCode, { error: message, details });
}

async function readBody(req) {
  let body = "";

  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1_000_000) {
      throw new Error("Body too large");
    }
  }

  return body ? JSON.parse(body) : {};
}

function normaliseTicket(input, existing = {}) {
  return {
    title: String(input.title ?? existing.title ?? "").trim(),
    requester: String(input.requester ?? existing.requester ?? "").trim(),
    team: String(input.team ?? existing.team ?? "Suporte").trim(),
    status: String(input.status ?? existing.status ?? "Aberto").trim(),
    priority: String(input.priority ?? existing.priority ?? "Média").trim(),
    category: String(input.category ?? existing.category ?? "Geral").trim(),
    dueDate: String(input.dueDate ?? existing.dueDate ?? "").trim(),
    description: String(input.description ?? existing.description ?? "").trim()
  };
}

function validateTicket(ticket) {
  const errors = [];

  if (ticket.title.length < 4) errors.push("O título deve ter pelo menos 4 caracteres.");
  if (ticket.requester.length < 2) errors.push("O requerente é obrigatório.");
  if (!allowedTeams.includes(ticket.team)) errors.push("Equipa inválida.");
  if (!allowedStatus.includes(ticket.status)) errors.push("Estado inválido.");
  if (!allowedPriority.includes(ticket.priority)) errors.push("Prioridade inválida.");
  if (!ticket.dueDate) errors.push("A data limite é obrigatória.");

  return errors;
}

function createId(tickets) {
  const numbers = tickets
    .map((ticket) => Number(String(ticket.id).replace("TCK-", "")))
    .filter(Number.isFinite);

  return `TCK-${Math.max(1000, ...numbers) + 1}`;
}

function buildMetrics(tickets) {
  const open = tickets.filter((ticket) => ticket.status !== "Resolvido").length;
  const critical = tickets.filter((ticket) => ticket.priority === "Crítica").length;
  const resolved = tickets.filter((ticket) => ticket.status === "Resolvido").length;

  return {
    total: tickets.length,
    open,
    critical,
    resolved,
    byStatus: allowedStatus.map((status) => ({
      label: status,
      value: tickets.filter((ticket) => ticket.status === status).length
    })),
    byTeam: allowedTeams.map((team) => ({
      label: team,
      value: tickets.filter((ticket) => ticket.team === team).length
    }))
  };
}

async function handleApi(req, res, pathname) {
  const tickets = await readTickets();
  const parts = pathname.split("/").filter(Boolean);
  const id = parts[2];

  if (pathname === "/api/tickets" && req.method === "GET") {
    sendJson(res, 200, tickets);
    return;
  }

  if (pathname === "/api/metrics" && req.method === "GET") {
    sendJson(res, 200, buildMetrics(tickets));
    return;
  }

  if (pathname === "/api/tickets" && req.method === "POST") {
    const body = await readBody(req);
    const ticketData = normaliseTicket(body);
    const errors = validateTicket(ticketData);

    if (errors.length) {
      sendError(res, 400, "Dados inválidos.", errors);
      return;
    }

    const now = new Date().toISOString();
    const ticket = {
      id: createId(tickets),
      ...ticketData,
      createdAt: now,
      updatedAt: now
    };

    tickets.unshift(ticket);
    await writeTickets(tickets);
    sendJson(res, 201, ticket);
    return;
  }

  if (parts[0] === "api" && parts[1] === "tickets" && id) {
    const index = tickets.findIndex((ticket) => ticket.id === id);

    if (index === -1) {
      sendError(res, 404, "Ticket não encontrado.");
      return;
    }

    if (req.method === "GET") {
      sendJson(res, 200, tickets[index]);
      return;
    }

    if (req.method === "PATCH") {
      const body = await readBody(req);
      const ticketData = normaliseTicket(body, tickets[index]);
      const errors = validateTicket(ticketData);

      if (errors.length) {
        sendError(res, 400, "Dados inválidos.", errors);
        return;
      }

      tickets[index] = {
        ...tickets[index],
        ...ticketData,
        updatedAt: new Date().toISOString()
      };

      await writeTickets(tickets);
      sendJson(res, 200, tickets[index]);
      return;
    }

    if (req.method === "DELETE") {
      const [removed] = tickets.splice(index, 1);
      await writeTickets(tickets);
      sendJson(res, 200, removed);
      return;
    }
  }

  sendError(res, 404, "Rota não encontrada.");
}

async function serveStatic(req, res, pathname) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const safePath = normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(publicDir, safePath);
  const extension = extname(filePath);

  try {
    const file = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": mimeTypes[extension] || "application/octet-stream"
    });
    res.end(file);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (pathname.startsWith("/api/")) {
      await handleApi(req, res, pathname);
      return;
    }

    await serveStatic(req, res, pathname);
  } catch (error) {
    sendError(res, 500, "Erro interno.", [error.message]);
  }
});

server.listen(port, () => {
  console.log(`ServiceDesk Lite running at http://localhost:${port}`);
});
