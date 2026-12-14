import { Suspense, use, useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from './Button';
import { ErrorBoundary } from './ErrorBoundary';
import { Skeleton } from './Skeleton/Skeleton';
import { Text } from './Text';

const meta = {
  title: 'Components/Status/ErrorBoundary',
  component: ErrorBoundary,
  tags: [
    'autodocs',
    'react',
    'render error',
    'fallback',
    'error boundary',
    'suspense',
    'retry',
  ],
  args: {
    children: (
      <Text>Content renders normally until a child throws an error.</Text>
    ),
  },
} satisfies Meta<typeof ErrorBoundary>;

export default meta;
type Story = StoryObj<typeof meta>;

const Broken = (): never => {
  throw new Error('Chart data could not be parsed.');
};

export const Default: Story = {};

export const ElementFallback: Story = {
  args: {
    children: <Broken />,
    fallback: <Text color="error">Content could not load.</Text>,
  },
};

export const ErrorFallback: Story = {
  args: {
    children: <Broken />,
    fallback: (error) => <Text color="error">{error.message}</Text>,
  },
};

/** No fallback renders nothing: for supporting content the page works without. */
export const NonBlocking: Story = {
  args: {
    children: <Broken />,
    fallback: undefined,
    uxImpact: 'non-blocking',
  },
  render: (args) => (
    <div className="flex items-center gap-space-2">
      <Text>Gateway</Text>
      <ErrorBoundary {...args} />
    </div>
  ),
};

const Flaky = ({ fail }: { fail: boolean }) => {
  if (fail) throw new Error('Request timed out.');
  return <Text>Loaded on retry.</Text>;
};

/** `onReset` clears what caused the error before `retry` renders the children again. */
export const Retry: Story = {
  render: function Render() {
    const [fail, setFail] = useState(true);
    return (
      <ErrorBoundary
        onReset={() => setFail(false)}
        fallback={(error, retry) => (
          <div className="flex items-center gap-space-2">
            <Text color="error">{error.message}</Text>
            <Button onClick={retry}>Retry</Button>
          </div>
        )}
      >
        <Flaky fail={fail} />
      </ErrorBoundary>
    );
  },
};

const Status = ({ request }: { request: Promise<string> }) => (
  <Text>{use(request)}</Text>
);

/** The boundary sits outside `Suspense`, so a failed request replaces the loading state. */
export const WithSuspense: Story = {
  render: function Render() {
    const [request] = useState(
      () =>
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error('Status unavailable.')), 1500)
        )
    );
    return (
      <ErrorBoundary
        fallback={(error) => <Text color="error">{error.message}</Text>}
      >
        <Suspense fallback={<Skeleton className="h-5 w-32" />}>
          <Status request={request} />
        </Suspense>
      </ErrorBoundary>
    );
  },
};
