import { ChatPlan, toChatPlanItems, type ChatPlanItem } from '..';
import { render, screen, within } from '../../../test-utils';

const items: ChatPlanItem[] = [
  { id: '1', label: 'Read the docs', status: 'completed' },
  { id: '2', label: 'Draft the outline', status: 'in-progress' },
  { id: '3', label: 'Write the summary', status: 'pending' },
];

describe('ChatPlan', () => {
  it('summarizes progress and the current task while collapsed', () => {
    render(<ChatPlan items={items} />);
    const toggle = screen.getByRole('button', { name: /Plan/ });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveTextContent('Task 2 of 3');
    expect(toggle).toHaveTextContent('Draft the outline');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('lists every task with its status when expanded', async () => {
    const { user } = render(<ChatPlan items={items} title="Research plan" />);

    await user.click(screen.getByRole('button', { name: /Research plan/ }));
    const list = screen.getByRole('list', { name: 'Research plan tasks' });
    const rows = within(list).getAllByRole('listitem');

    expect(rows.map((row) => row.textContent)).toEqual([
      'Read the docs (Completed)',
      'Draft the outline (In progress)',
      'Write the summary (Pending)',
    ]);
  });

  it.each([
    [
      [
        { id: '1', label: 'A', status: 'completed' },
        { id: '2', label: 'B', status: 'pending' },
      ],
      '1 of 2 done',
    ],
    [
      [
        { id: '1', label: 'A', status: 'completed' },
        { id: '2', label: 'B', status: 'completed' },
      ],
      'All 2 done',
    ],
  ] satisfies [ChatPlanItem[], string][])(
    'counts finished tasks when none is in progress',
    (planItems, summary) => {
      render(<ChatPlan items={planItems} />);
      expect(screen.getByRole('button', { name: /Plan/ })).toHaveTextContent(
        summary
      );
    }
  );

  it('renders nothing without tasks', () => {
    const { container } = render(<ChatPlan items={[]} />, {
      withProviders: false,
    });
    expect(container).toBeEmptyDOMElement();
  });
});

describe('toChatPlanItems', () => {
  const ids = (items: ChatPlanItem[]) => items.map(({ id }) => id);

  it('maps deep agent todos to plan items', () => {
    expect(
      toChatPlanItems([
        { content: 'Read the docs', status: 'completed' },
        { content: 'Draft the outline', status: 'in_progress' },
        { content: 'Write the summary', status: 'pending' },
      ]).map(({ label, status }) => ({ label, status }))
    ).toEqual([
      { label: 'Read the docs', status: 'completed' },
      { label: 'Draft the outline', status: 'in-progress' },
      { label: 'Write the summary', status: 'pending' },
    ]);
  });

  it("keeps each task's id when the agent inserts a task before it", () => {
    const before = toChatPlanItems([
      { content: 'Read the docs' },
      { content: 'Write the summary' },
    ]);
    const after = toChatPlanItems([
      { content: 'Check the sources' },
      { content: 'Read the docs' },
      { content: 'Write the summary' },
    ]);

    expect(ids(after).slice(1)).toEqual(ids(before));
    expect(ids(before)).not.toContain(ids(after)[0]);
  });

  it('gives repeated tasks distinct ids', () => {
    const items = toChatPlanItems([
      { content: 'Run the tests' },
      { content: 'Run the tests' },
    ]);

    expect(new Set(ids(items)).size).toBe(2);
  });

  it('skips entries that are not todos', () => {
    expect(toChatPlanItems('not a list')).toEqual([]);
    expect(
      toChatPlanItems([{ title: 'No content' }, { content: 'Kept' }]).map(
        ({ label, status }) => ({ label, status })
      )
    ).toEqual([{ label: 'Kept', status: 'pending' }]);
  });
});
