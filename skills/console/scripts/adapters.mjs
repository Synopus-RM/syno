// Cloud runtime host adapters for Claude Code, Codex Cloud, Gemini/Antigravity
// and Generic JSON/CLI runners (PRD S-27). Pure & self-contained (cloud-copy safe).

export const HOSTS = ["claude", "codex", "antigravity", "generic"];

function normalizeHost(host) {
  const h = String(host ?? "claude").toLowerCase();
  return HOSTS.includes(h) ? h : "generic";
}

/**
 * Normalizes a host-specific PreToolUse / action event into Syno Console's canonical
 * shape so guard.mjs enforces identical authority, lane, push & archive rules.
 */
export function normalizeEvent(host, input) {
  if (!input || typeof input !== "object") return null;
  const h = normalizeHost(host);
  if (h === "claude") return input;

  // Generic / Codex / Antigravity normalized event shapes.
  if (input.tool_name && input.tool_input) return input;
  const action = String(input.action ?? input.type ?? "").toLowerCase();
  if (action === "push" || action === "shell" || action === "bash" || action === "run_command") {
    return { tool_name: "Bash", tool_input: { command: input.command ?? input.CommandLine ?? "" } };
  }
  if (action === "spawn" || action === "invoke_subagent" || action === "create_session") {
    return {
      tool_name: "mcp__host__create_session",
      tool_input: {
        title: input.title ?? input.Role ?? "",
        outcome_branch: input.branch ?? input.outcome_branch ?? "",
        permission_mode: input.permission_mode ?? "auto",
        append_system_prompt: input.system ?? input.append_system_prompt ?? "",
      },
    };
  }
  if (action === "archive" || action === "kill_subagent") {
    return { tool_name: "mcp__host__archive_session", tool_input: { session_id: input.sessionId ?? input.session_id ?? "" } };
  }
  if (action === "ask" || action === "ask_question") {
    return { tool_name: "AskUserQuestion", tool_input: input };
  }
  if (action === "plan") {
    return { tool_name: "EnterPlanMode", tool_input: input };
  }
  if (action === "merge_pr") {
    return { tool_name: "mcp__host__merge_pull_request", tool_input: input };
  }
  if (action === "write" || action === "edit" || action === "write_file" || action === "edit_file") {
    return { tool_name: "Write", tool_input: { file_path: input.path ?? input.file_path ?? input.Path ?? "" } };
  }
  return input;
}

/** Builds a host-ready spawn payload from canonical Console fields (AC-HM.2). */
export function buildSpawnPayload(host, { names, repoUrl, card, brief, route, cfg }) {
  const h = normalizeHost(host);
  const baseClaude = {
    title: names.title,
    tags: names.tags,
    permission_mode: cfg?.autoMode ? "auto" : "default",
    source_url: repoUrl ?? null,
    source_revision: names.parentBranch,
    outcome_branch: names.branch,
    append_system_prompt: card,
    prompt: brief,
  };
  if (h === "claude") return baseClaude;
  if (h === "codex") {
    return {
      host: "codex",
      title: names.title,
      branch: names.branch,
      base_branch: names.parentBranch,
      model: route?.model ?? null,
      effort: route?.effort ?? "medium",
      system: card,
      prompt: brief,
    };
  }
  if (h === "antigravity") {
    return {
      host: "antigravity",
      Role: names.title,
      TypeName: "self",
      Model: route?.model ?? "inherit",
      Workspace: "branch",
      Prompt: `${card}\n\n${brief}`,
    };
  }
  return {
    host: "generic",
    id: names.id,
    title: names.title,
    branch: names.branch,
    parentBranch: names.parentBranch,
    tier: route?.tier ?? "balanced",
    effort: route?.effort ?? "medium",
    model: route?.model ?? null,
    system: card,
    prompt: brief,
  };
}
