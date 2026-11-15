import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Heading, Text } from '@forge/react';
import { call } from './call';
import type { Settings } from '../types';

// MUST 1: setup page. Skeleton: shows the saved settings.
const App = () => {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    call<Settings>('getSettings').then(setSettings);
  }, []);

  return (
    <>
      <Heading as="h1">Tessra setup</Heading>
      <Text>Two halves. One truth. Then you pay.</Text>
      <Text>{settings ? `Mode: ${settings.mode}` : 'Loading…'}</Text>
    </>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
