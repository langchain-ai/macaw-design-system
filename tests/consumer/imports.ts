import {
  Attachment,
  Button,
  Card,
  ChatRichContent as RootChatRichContent,
  Pagination as RootPagination,
  StatusBadge,
  Text,
} from '@langchain/macaw-components';
import type {
  StatusBadgeProps,
  StatusBadgeVariant,
} from '@langchain/macaw-components';
import {
  Accordion,
  AccordionItem,
} from '@langchain/macaw-components/Accordion';
import type {
  AccordionItemMenuItem,
  AccordionItemProps,
} from '@langchain/macaw-components/Accordion';
import { AttachmentList } from '@langchain/macaw-components/Attachment';
import type { AttachmentProps } from '@langchain/macaw-components/Attachment';
import { BarChart } from '@langchain/macaw-components/BarChart';
import {
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
} from '@langchain/macaw-components/Breadcrumb';
import type {
  BreadcrumbProps,
  BreadcrumbLinkProps,
  BreadcrumbPageProps,
} from '@langchain/macaw-components/Breadcrumb';
import type { ButtonProps } from '@langchain/macaw-components/Button';
import { ChartCardSkeleton } from '@langchain/macaw-components/ChartCard';
import type { ChartCardSkeletonVariant } from '@langchain/macaw-components/ChartCard';
import {
  ChatComposer,
  ChatComposerContext,
  ChatComposerInput,
  ChatComposerModelSelect,
  ChatComposerTextarea,
} from '@langchain/macaw-components/ChatComposer';
import type {
  ChatComposerInputProps,
  ChatComposerModelOption,
  ChatComposerModelSelectProps,
  ChatComposerProps,
  ChatComposerTextareaProps,
} from '@langchain/macaw-components/ChatComposer';
import { ChatContextWindowPopover } from '@langchain/macaw-components/ChatContextWindowPopover';
import type { ChatContextWindowPopoverProps } from '@langchain/macaw-components/ChatContextWindowPopover';
import { ChatConversation } from '@langchain/macaw-components/ChatConversation';
import type { ChatConversationProps } from '@langchain/macaw-components/ChatConversation';
import {
  ChatConversationList,
  ChatConversationListGroup,
  ChatConversationListItem,
} from '@langchain/macaw-components/ChatConversationList';
import type {
  ChatConversationListGroupActions,
  ChatConversationListItemActions,
  ChatConversationListProps,
} from '@langchain/macaw-components/ChatConversationList';
import {
  ChatMessage,
  ChatMessageActions,
} from '@langchain/macaw-components/ChatMessage';
import type { ChatMessageModel } from '@langchain/macaw-components/ChatMessage';
import { ChatPlan } from '@langchain/macaw-components/ChatPlan';
import type {
  ChatPlanItem,
  ChatPlanProps,
} from '@langchain/macaw-components/ChatPlan';
import {
  ChatRichContent,
  ChatRichContentChoices,
  ChatRichContentFallback,
} from '@langchain/macaw-components/ChatRichContent';
import type {
  ChatRichContentChoicesProps,
  ChatRichContentChoicesValue,
  ChatRichContentFallbackProps,
  ChatRichContentNavigation,
  ChatRichContentProps,
  ChatRichContentRenderer,
  ChatRichContentRendererContext,
  ChatRichContentState,
} from '@langchain/macaw-components/ChatRichContent';
import {
  ChatState,
  formatChatDuration,
} from '@langchain/macaw-components/ChatState';
import type {
  ChatStateProps,
  ChatStateStatus,
  ChatStateTimerPrecision,
} from '@langchain/macaw-components/ChatState';
import {
  ChatThread,
  deepAgentTools,
  toChatThread,
  toHumanInTheLoopResponse,
  useLangGraphChatThread,
} from '@langchain/macaw-components/ChatThread';
import type {
  ChatThreadController,
  ChatThreadProps,
  ChatThreadSelectors,
  ChatThreadStream,
} from '@langchain/macaw-components/ChatThread';
import {
  ChatToolCall,
  ChatToolCallGroup,
  ChatToolCallReasoning,
} from '@langchain/macaw-components/ChatToolCall';
import type {
  ChatToolCallModel,
  ChatToolCallProps,
} from '@langchain/macaw-components/ChatToolCall';
import {
  Checklist,
  ChecklistItem,
  ChecklistSection,
} from '@langchain/macaw-components/Checklist';
import type {
  ChecklistProps,
  ChecklistItemProps,
  ChecklistSectionProps,
} from '@langchain/macaw-components/Checklist';
import {
  Code,
  CodeLanguageSelect,
  CodeToolbar,
  resolveCodeLanguage,
} from '@langchain/macaw-components/Code';
import type {
  CodeLanguageSelectProps,
  CodeProps,
  CodeToolbarProps,
} from '@langchain/macaw-components/Code';
import { CodeLite } from '@langchain/macaw-components/Code/CodeLite';
import type { CodeLanguageType } from '@langchain/macaw-components/Code/types';
import {
  HeatmapChart,
  HeatmapBlock,
} from '@langchain/macaw-components/HeatmapChart';
import type { HeatmapChartProps } from '@langchain/macaw-components/HeatmapChart';
import { AppThemeProvider } from '@langchain/macaw-components/hooks/AppThemeProvider';
import { useDebouncedCommit } from '@langchain/macaw-components/hooks/useDebouncedCommit';
import { CheckIcon } from '@langchain/macaw-components/icons';
import type {
  InputIconAction,
  InputProps,
} from '@langchain/macaw-components/Input';
import {
  MarkdownDisplay,
  prepareMarkdownXml,
} from '@langchain/macaw-components/MarkdownDisplay';
import type { MarkdownDisplayProps } from '@langchain/macaw-components/MarkdownDisplay';
import { Pagination } from '@langchain/macaw-components/Pagination';
import type {
  PaginationProps,
  PaginationLabels,
} from '@langchain/macaw-components/Pagination';
import {
  AnthropicLogo,
  GeminiLogo,
  OpenAILogo,
} from '@langchain/macaw-components/ProviderLogo';
import {
  RadarChart,
  type RadarChartProps,
} from '@langchain/macaw-components/RadarChart';
import { SankeyChart } from '@langchain/macaw-components/SankeyChart';
import type { SankeyChartProps } from '@langchain/macaw-components/SankeyChart';
import tailwindPreset from '@langchain/macaw-components/tailwind-preset';
import {
  ThinkingState,
  LoadingIndicator,
} from '@langchain/macaw-components/ThinkingState';
import type {
  LoadingIndicatorProps,
  ThinkingStateProps,
} from '@langchain/macaw-components/ThinkingState';
import { useScrollParent } from '@langchain/macaw-components/utils/VirtuosoCustomScrollParentContext/useScrollParent';

const buttonProps: ButtonProps = { children: 'Continue' };
const language: CodeLanguageType = 'json';
// @ts-expect-error Button changes and native links are mutually exclusive.
const mixedPaginationNavigation: PaginationProps = {
  page: 1,
  pageCount: 10,
  onPageChange() {},
  getPageHref: () => '/',
};

// @ts-expect-error A known page count or hasNextPage is required.
const missingPaginationCount: PaginationProps = { page: 1, onPageChange() {} };
// @ts-expect-error Known and unknown totals are mutually exclusive.
const mixedPaginationCount: PaginationProps = {
  page: 1,
  pageCount: 10,
  hasNextPage: true,
  onPageChange() {},
};

void [
  RootPagination,
  { page: (page) => `Page ${page}` } satisfies PaginationLabels,
  Pagination,
  { page: 1, pageCount: 10, onPageChange() {} } satisfies PaginationProps,
  {
    page: 3,
    pageCount: 10,
    getPageHref: (page) => `/results?page=${page}`,
    size: 'sm',
    labels: { summary: (page, count) => `${page} of ${count}` },
    'aria-label': 'Search result pages',
  } satisfies PaginationProps,
  // @ts-expect-error Pagination needs a callback or a native URL builder.
  { page: 1, pageCount: 10 } satisfies PaginationProps,
  mixedPaginationNavigation,
  missingPaginationCount,
  mixedPaginationCount,
  { page: 3, hasNextPage: true, onPageChange() {} } satisfies PaginationProps,
  {
    page: 3,
    hasNextPage: false,
    getPageHref: (page) => `/results?page=${page}`,
    labels: { page: (page) => `Page ${page}` },
  } satisfies PaginationProps,
  AnthropicLogo,
  GeminiLogo,
  OpenAILogo,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
  { 'aria-label': 'Breadcrumb' } satisfies BreadcrumbProps,
  {
    'aria-label': 'Project breadcrumb',
    condensed: true,
  } satisfies BreadcrumbProps,
  { condensed: false } satisfies BreadcrumbProps,
  { href: '/files', children: 'Files' } satisfies BreadcrumbLinkProps,
  { children: 'Notes', title: 'Current note' } satisfies BreadcrumbPageProps,
  { children: 'Notes', tabIndex: -1 } satisfies BreadcrumbPageProps,
  Accordion,
  AccordionItem,
  { title: 'Notifications', contents: 'Email' } satisfies AccordionItemProps,
  {
    label: 'Remove',
    description: 'Revokes access immediately',
    onSelect: () => {},
    tone: 'destructive',
  } satisfies AccordionItemMenuItem,
  ChatConversationList,
  ChatConversationListGroup,
  ChatConversationListItem,
  {
    'aria-label': 'Conversations',
    loading: true,
  } satisfies ChatConversationListProps,
  {
    onRename: () => {},
    pinned: true,
  } satisfies ChatConversationListItemActions,
  { onDelete: () => {} } satisfies ChatConversationListGroupActions,
  StatusBadge,
  'warning' satisfies StatusBadgeVariant,
  { children: 'Active', size: 'sm' } satisfies StatusBadgeProps,
  Attachment,
  AttachmentList,
  {
    name: 'report.pdf',
    status: 'uploading',
    disabled: true,
  } satisfies AttachmentProps,
  ChatComposer,
  ChatComposerContext,
  ChatComposerInput,
  { value: '', onChange: () => {} } satisfies ChatComposerInputProps,
  ChatComposerModelSelect,
  {
    options: [
      {
        value: 'sonnet',
        group: 'Anthropic',
        icon: null,
        badge: 'Default',
      } satisfies ChatComposerModelOption,
    ],
    value: 'sonnet',
    searchThreshold: 0,
    onChange: () => {},
  } satisfies ChatComposerModelSelectProps,
  {
    options: [],
    // @ts-expect-error Model groups are derived from options, not a separate input.
    groups: [],
    onChange: () => {},
  } satisfies ChatComposerModelSelectProps,
  {
    options: [{ value: 'sonnet', label: 'Sonnet' }],
    value: 'sonnet',
    onChange: () => {},
    // @ts-expect-error Selection metadata comes from options via value.
    selectedOption: { value: 'sonnet', label: 'Sonnet' },
  } satisfies ChatComposerModelSelectProps,
  ChatComposerTextarea,
  {
    name: 'message',
    value: '',
    onChange: () => {},
    onKeyDown: () => {},
    ref: { current: null },
  } satisfies ChatComposerTextareaProps,
  { action: 'sending' } satisfies ChatComposerProps,
  // @ts-expect-error onStop belongs to action="stop".
  { action: 'sending', onStop: () => {} } satisfies ChatComposerProps,
  ChatContextWindowPopover,
  {
    tokensUsed: 65_800,
    contextWindow: 200_000,
    warningThreshold: 0.9,
    description: 'Estimated from the latest request.',
    children: null,
    footer: null,
  } satisfies ChatContextWindowPopoverProps,
  ChatConversation,
  {
    children: null,
    label: 'Support chat',
    follow: 'none',
    pinnedMessageId: 'message-1',
    viewportRef: { current: null },
  } satisfies ChatConversationProps,
  ChatMessage,
  ChatMessageActions,
  RootChatRichContent,
  ChatRichContent,
  ChatRichContentChoices,
  ChatRichContentFallback,
  { title: 'Review', variant: 'approval' } satisfies ChatRichContentProps,
  {
    title: 'Review',
    variant: 'approval',
    // @ts-expect-error onSkip belongs to the form variant.
    onSkip() {},
  } satisfies ChatRichContentProps,
  'validation-error' satisfies ChatRichContentState,
  { current: 1, total: 2, onChange() {} } satisfies ChatRichContentNavigation,
  ((context: ChatRichContentRendererContext) =>
    context.errorId) satisfies ChatRichContentRenderer,
  { selected: [] } satisfies ChatRichContentChoicesValue,
  {
    mode: 'single',
    options: [],
    value: { selected: [] },
    onChange() {},
    'aria-label': 'Tasks',
  } satisfies ChatRichContentChoicesProps,
  {} satisfies ChatRichContentFallbackProps,
  ChatState,
  { status: 'streaming', showElapsed: true } satisfies ChatStateProps,
  'input-required' satisfies ChatStateStatus,
  'tenths' satisfies ChatStateTimerPrecision,
  formatChatDuration(65_000) satisfies string,
  Checklist,
  ChecklistItem,
  ChecklistSection,
  { title: 'Setup', completed: 1, total: 2 } satisfies ChecklistProps,
  {
    title: 'Connect',
    status: 'completed',
    expanded: false,
  } satisfies ChecklistItemProps,
  {
    title: 'Get Started',
    steps: [true, false],
    defaultExpanded: true,
  } satisfies ChecklistSectionProps,
  ChatPlan,
  {
    items: [{ id: '1', label: 'Search', status: 'in-progress' }],
  } satisfies ChatPlanProps,
  { id: '1', label: 'Search', status: 'completed' } satisfies ChatPlanItem,
  {
    title: 'Review',
    variant: 'approval',
    edit: { content: null, onSubmit() {} },
  } satisfies ChatRichContentProps,
  ChatThread,
  useLangGraphChatThread,
  deepAgentTools,
  toChatThread({ messages: [{ type: 'human', content: 'Hi' }] }).turns,
  toHumanInTheLoopResponse,
  {
    messages: [],
    isLoading: false,
    submit() {},
    stop() {},
  } satisfies ChatThreadStream,
  {} satisfies ChatThreadSelectors,
  {
    stream: { messages: [], isLoading: false, submit() {}, stop() {} },
  } satisfies ChatThreadProps,
  {
    thread: {
      model: { turns: [], interrupts: [], queued: [], status: 'idle' },
      actions: { async send() {} },
    } satisfies ChatThreadController,
  } satisfies ChatThreadProps,
  ChatToolCall,
  ChatToolCallGroup,
  ChatToolCallReasoning,
  {
    toolCall: { id: 'search-1', name: 'search', status: 'running' },
  } satisfies ChatToolCallProps,
  {
    id: 'search-1',
    name: 'search',
    status: 'succeeded',
  } satisfies ChatToolCallModel,
  {
    id: 'message',
    role: 'assistant',
    status: 'completed',
    content: [{ id: 'text', type: 'text', text: 'Hello' }],
  } satisfies ChatMessageModel,
  HeatmapChart,
  HeatmapBlock,
  {
    data: [[0, 50, 100]],
    size: 'sm',
    color: 'blue',
  } satisfies HeatmapChartProps,
  RadarChart,
  {
    data: [{ id: 'axis', label: 'Axis', value: 1, color: 'currentColor' }],
    renderTooltip: (datum) => datum.label,
  } satisfies RadarChartProps,
  {
    axes: [{ id: 'axis', label: 'Axis' }],
    series: [{ id: 'series', label: 'Series', values: { axis: 1 } }],
    renderAxisTooltip: (axis) => axis.values.map(({ label }) => label).join(),
    selectedIds: new Set(['series']),
    excludedIds: new Set(['other-series']),
    activeLegendItemId: 'series',
  } satisfies RadarChartProps,
  SankeyChart,
  { nodes: [], links: [], minimumPlotWidth: 0 } satisfies SankeyChartProps,
  MarkdownDisplay,
  prepareMarkdownXml,
  {
    content: '# Markdown',
    isStreaming: true,
    codeOverflow: 'wrap',
    xmlTags: 'sections',
  } satisfies MarkdownDisplayProps,
  useDebouncedCommit,
  ThinkingState,
  LoadingIndicator,
  { size: 'xs' } satisfies LoadingIndicatorProps,
  {
    showElapsed: true,
    elapsedMs: 1500,
    motion: 'subtle',
    size: 'xs',
    speed: 'slow',
  } satisfies ThinkingStateProps,
  { size: 'xs', leftIcon: CheckIcon, onChange: () => {} } satisfies InputProps,
  {
    icon: CheckIcon,
    label: 'Confirm',
    onClick: () => {},
  } satisfies InputIconAction,
  'line' satisfies ChartCardSkeletonVariant,
  'radar' satisfies ChartCardSkeletonVariant,
  'heatmap' satisfies ChartCardSkeletonVariant,
  ChartCardSkeleton,
  AppThemeProvider,
  BarChart,
  Button,
  Card,
  CheckIcon,
  Code,
  CodeLanguageSelect,
  CodeToolbar,
  resolveCodeLanguage('ts'),
  {
    language: 'json',
    value: '{}',
    showFoldGutter: false,
    onUpdate: () => {},
  } satisfies CodeProps,
  {
    value: 'ts',
    onChange: () => {},
    'aria-label': 'Snippet language',
  } satisfies CodeLanguageSelectProps,
  { language: 'JSON', children: 'Copy' } satisfies CodeToolbarProps,
  CodeLite,
  Text,
  buttonProps,
  language,
  tailwindPreset,
  useScrollParent,
];

// Keep the heavy table family available through its explicit subpath.
import {
  MacawTable,
  MacawTableToolbar,
  MacawTablePagination,
  MacawTableColumnVisibility,
  MacawTableRowExpander,
  createMacawTableSelectionColumn,
  useMacawTable,
} from '@langchain/macaw-components/MacawTable';
import type {
  MacawTableProps,
  UseMacawTableOptions,
} from '@langchain/macaw-components/MacawTable';
import type { Table, ColumnDef } from '@langchain/macaw-components/MacawTable';
type TableRecord = { id: string; name: string };
const tableColumns: ColumnDef<TableRecord>[] = [
  createMacawTableSelectionColumn<TableRecord>(),
  { accessorKey: 'name', header: 'Name' },
];
const tableOptions: UseMacawTableOptions<TableRecord> = {
  data: [],
  columns: tableColumns,
  getRowId: (row) => row.id,
  manualPagination: true,
  rowCount: 100,
};
function verifyTableContract(table: Table<TableRecord>) {
  return {
    table,
    label: 'Items',
    columnOptions: { name: { fill: true } },
    onRowClick: (row) => {
      void row.id;
    },
    renderFullWidthRow: (row) => row.original.name,
  } satisfies MacawTableProps<TableRecord>;
}
void [
  MacawTable,
  MacawTableToolbar,
  MacawTablePagination,
  MacawTableColumnVisibility,
  MacawTableRowExpander,
  useMacawTable,
  tableOptions,
  verifyTableContract,
];
