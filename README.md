# Auth0 MCP

Connect ADI agents and assistants to [Auth0](https://auth0.com/docs/get-started/auth0-mcp-server) through Auth0's official remote Model Context Protocol (MCP) server. Inspect and manage tenants, applications, APIs, Actions, and authentication logs.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `auth0` | Auth0's official Streamable HTTP MCP server (`https://mcp.auth0.com/mcp/management`) |

## What it does

- **Apps & APIs** — Inspect applications, callback URLs, scopes, and resource servers.
- **Actions & flows** — Review Auth0 Actions and authentication pipeline configuration.
- **Auth logs** — Search tenant logs to debug OAuth, SSO, and login failures.

## Install it

```sh
adi-mono marketplace install adi/auth0
```

This registers the `auth0` MCP server definition (`https://mcp.auth0.com/mcp/management`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp auth0
```

Verify the server definition:

```sh
adi-mono mcp show auth0
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.auth0.com/mcp/management`)
- **Auth**: OAuth 2.1 via Auth0 Universal Login — select the tenant to authorize when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "List the applications and APIs configured in my Auth0 tenant."

## Links

- Official MCP documentation: https://auth0.com/docs/get-started/auth0-mcp-server
