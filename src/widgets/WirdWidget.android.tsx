import { Column, LinearProgressIndicator, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import { emptyWirdProps, type WirdWidgetProps } from './types';

/**
 * Home screen widget for Android: today's wird as a bar and what comes next.
 * It runs away from the app, so it may only use what is passed in and the
 * small set of Compose pieces that widgets support.
 */
const WirdWidget = (props: WirdWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const accent = dark ? '#5FBF9A' : '#1F6B52';
  const text = dark ? '#F1EEE6' : '#1D1C1A';
  const soft = dark ? '#A7A59C' : '#6E6A61';
  const progress = props.total > 0 ? props.done / props.total : 0;
  return (
    <Column modifiers={[fillMaxSize(), background(dark ? '#1A1E1B' : '#FBF8F0'), cornerRadius(24), paddingAll(16)]}>
      <Text color={soft} maxLines={1} style={{ fontSize: 12, fontWeight: '600' }}>
        {`${props.title} · ${props.done}/${props.total}`}
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Text color={text} maxLines={2} style={{ fontSize: 17, fontWeight: 'bold' }}>
        {props.status}
      </Text>
      {props.next ? (
        <Text color={soft} maxLines={1} style={{ fontSize: 13 }}>
          {props.next}
        </Text>
      ) : null}
      <Spacer modifiers={[height(10)]} />
      <LinearProgressIndicator progress={progress} color={accent} modifiers={[fillMaxWidth()]} />
    </Column>
  );
};

export default createWidget('WirdWidget', WirdWidget, emptyWirdProps);
