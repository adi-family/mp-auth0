# Auth0

Connect ADI agents and assistants to [Auth0](https://auth0.com/docs/get-started/auth0-mcp-server) through Auth0's official remote Model Context Protocol (MCP) server, and react automatically to Auth0 Custom Webhook Log Streams. Inspect and manage tenants, applications, APIs, Actions, and authentication logs.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `auth0` | Auth0's official Streamable HTTP MCP server (`https://mcp.auth0.com/mcp/management`) |
| trigger | `auth0-webhook` | Webhook trigger (`POST /api/hooks/auth0-webhook`) that verifies the `Authorization` header, emits `auth0.log.<type>` ADI events, and optionally launches a security triage agent |

## What it does

- **Apps & APIs** — Inspect applications, callback URLs, scopes, and resource servers.
- **Actions & flows** — Review Auth0 Actions and authentication pipeline configuration.
- **Auth logs** — Search tenant logs to debug OAuth, SSO, and login failures.
- **Webhook automation** — Receive Auth0 Custom Webhook Log Streams (JSON Array, JSON Object, or JSON Lines), verify the `Authorization` token, emit `auth0.log.<type>` platform events, and optionally launch an agent on failed logins or anomaly limits.

## Install it

```sh
adi-mono marketplace install adi/auth0
```

This registers:

1. The `auth0` MCP server definition (`https://mcp.auth0.com/mcp/management`, Streamable HTTP transport) in your ADI MCP store.
2. The `auth0-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp auth0
```

Verify both elements:

```sh
adi-mono mcp show auth0
adi-mono triggers show auth0-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save auth0-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a Custom Webhook Log Stream in Auth0** — In the Auth0 Dashboard (**Monitoring → Streams → Create Stream → Custom Webhook**), paste your relay URL as the **Payload URL**, set **Content Format** to **JSON Array**, and enter a secret in **Authorization Token** (e.g. `Bearer <your-secret>` or `<your-secret>`).

3. **Store the secret in ADI** so `auth0-webhook` verifies the `Authorization` header:

```sh
adi-mono secrets set AUTH0_WEBHOOK_SECRET "<your-auth0-webhook-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `AUTH0_WEBHOOK_SECRET` | Name of the ADI secret holding your Auth0 Log Stream Authorization token. |
| `agent` | `""` | Optional ADI agent id to launch when a matching log event arrives. |
| `events` | `f,fp,fu,limit_wc,limit_ui,fapi` | Comma-separated Auth0 log event type codes that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `auth0.log.<type>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.auth0.com/mcp/management`)
- **Auth**: OAuth 2.1 via Auth0 Universal Login — select the tenant to authorize when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "List the applications and APIs configured in my Auth0 tenant."

## Links

- Official MCP documentation: https://auth0.com/docs/get-started/auth0-mcp-server
- Auth0 Custom Webhook Log Streams documentation: https://auth0.com/docs/customize/log-streams/custom-log-streams
