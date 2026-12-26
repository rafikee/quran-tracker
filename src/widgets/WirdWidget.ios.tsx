import { Gauge, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  gaugeStyle,
  lineLimit,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import { emptyWirdProps, type WirdWidgetProps } from './types';

/**
 * Home screen and Lock Screen widget: a ring for today's wird and what comes
 * next. It runs on its own, away from the app, so it may only use what is
 * passed in and the SwiftUI pieces above. Tapping it opens the app.
 */
const WirdWidget = (props: WirdWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const accent = dark ? '#5FBF9A' : '#1F6B52';
  const soft = dark ? '#A7A59C' : '#6E6A61';
  const background = dark ? '#1A1E1B' : '#FBF8F0';
  const progress = props.total > 0 ? props.done / props.total : 0;
  const count = `${props.done}/${props.total}`;

  if (env.widgetFamily === 'accessoryInline') {
    return <Text>{props.next ? `${count} · ${props.next}` : props.status}</Text>;
  }

  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <Gauge
        value={progress}
        currentValueLabel={<Text>{count}</Text>}
        modifiers={[gaugeStyle('circularCapacity'), widgetURL('muraja3a://')]}
      />
    );
  }

  const ring = (
    <Gauge
      value={progress}
      currentValueLabel={<Text modifiers={[font({ size: 15, weight: 'bold', design: 'rounded' })]}>{count}</Text>}
      modifiers={[gaugeStyle('circularCapacity'), tint(accent)]}
    />
  );
  const words = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1)]}>{props.title}</Text>
      <Text modifiers={[font({ size: 16, weight: 'bold' }), lineLimit(2)]}>{props.status}</Text>
      {props.next ? (
        <Text modifiers={[font({ size: 13 }), foregroundStyle(soft), lineLimit(1)]}>{props.next}</Text>
      ) : null}
    </VStack>
  );

  if (env.widgetFamily === 'systemMedium') {
    return (
      <HStack spacing={16} modifiers={[containerBackground(background, 'widget'), widgetURL('muraja3a://')]}>
        {ring}
        {words}
        <Spacer />
      </HStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={8} modifiers={[containerBackground(background, 'widget'), widgetURL('muraja3a://')]}>
      <HStack>
        {ring}
        <Spacer />
      </HStack>
      {words}
    </VStack>
  );
};

export default createWidget('WirdWidget', WirdWidget, emptyWirdProps);
