import { Column, LinearProgressIndicator, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import { emptyWirdProps, type WirdWidgetProps } from './types';

/**
 * Home screen widget for Android: what to review next, the pages left and today's progress as a bar.
 * It runs away from the app, so it may only use what is passed in and the
 * small set of Compose pieces that widgets support.
 */
const WirdWidget = (props: WirdWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const accent = dark ? '#5FBF9A' : '#1F6B52';
  const text = dark ? '#F1EEE6' : '#1D1C1A';
  const soft = dark ? '#A7A59C' : '#6E6A61';
  const progress = props.state === 'done' ? 1 : props.total > 0 ? props.done / props.total : 0;
  return (
    <Column modifiers={[fillMaxSize(), background(dark ? '#1A1E1B' : '#FBF8F0'), cornerRadius(24), paddingAll(16)]}>
      <Text color={soft} maxLines={1} style={{ fontSize: 12, fontWeight: '600' }}>
        {props.title}
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Text color={text} maxLines={2} style={{ fontSize: 20, fontWeight: 'bold' }}>
        {props.headline}
      </Text>
      {props.sub ? (
        <Text color={soft} maxLines={1} style={{ fontSize: 13 }}>
          {props.sub}
        </Text>
      ) : null}
      <Spacer modifiers={[height(8)]} />
      {props.count ? (
        <Text color={accent} maxLines={1} style={{ fontSize: 13, fontWeight: '600' }}>
          {props.count}
        </Text>
      ) : null}
      <Spacer modifiers={[height(6)]} />
      <LinearProgressIndicator progress={progress} color={accent} modifiers={[fillMaxWidth()]} />
    </Column>
  );
};

export default createWidget('WirdWidget', WirdWidget, emptyWirdProps);
