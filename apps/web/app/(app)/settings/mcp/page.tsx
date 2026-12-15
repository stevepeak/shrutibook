import type { Metadata } from 'next'

import { McpAuditSection } from '@/components/settings/mcp-audit-section'
import { McpConnectionsSection } from '@/components/settings/mcp-connections-section'
import {
  type McpTool,
  McpToolsSection,
} from '@/components/settings/mcp-tools-section'
import { APP_MCP_TOOLS } from '@/lib/app-mcp'
import { listMcpToolCalls } from '@/lib/mcp-audit'
import { listMcpConnections } from '@/lib/mcp-connections'
import { APP_MCP_PATH, resourceUrl } from '@/lib/mcp-resources'
import { getRequestSession } from '@/lib/request-session'

export const metadata: Metadata = { title: 'MCP' }

const tools: McpTool[] = Object.entries(APP_MCP_TOOLS).map(([name, tool]) => ({
  name,
  ...tool,
}))

export default async function McpSettingsPage() {
  const session = await getRequestSession()
  const [connections, auditEntries] = session
    ? await Promise.all([
        listMcpConnections(session.user.id),
        listMcpToolCalls(session.user.id),
      ])
    : [[], []]

  return (
    <>
      <McpConnectionsSection
        connections={connections}
        url={resourceUrl(APP_MCP_PATH)}
      />
      <McpToolsSection tools={tools} />
      <McpAuditSection entries={auditEntries} />
    </>
  )
}
