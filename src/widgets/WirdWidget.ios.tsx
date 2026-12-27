import { Gauge, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  fixedSize,
  font,
  foregroundStyle,
  gaugeStyle,
  lineLimit,
  minimumScaleFactor,
  multilineTextAlignment,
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
    return <Text>{props.next ? `${count}  ${props.next}` : props.status}</Text>;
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

  // The same picture as the card in the app: words at the start, the ring at
  // the end, nothing written inside it. Arabic is laid out the other way round.
  const side = props.rtl ? 'trailing' : 'leading';
  const ring = <Gauge value={progress} modifiers={[gaugeStyle('circularCapacity'), tint(accent)]} />;
  const title = (
    <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1)]}>{props.title}</Text>
  );
  const status = (
    <Text
      modifiers={[
        font({ size: 17, weight: 'bold' }),
        lineLimit(2),
        minimumScaleFactor(0.8),
        multilineTextAlignment(side),
        // Without this the line is cut short instead of wrapping to its second line.
        fixedSize({ horizontal: false, vertical: true }),
      ]}>
      {props.status}
    </Text>
  );
  const next = props.next ? (
    <Text modifiers={[font({ size: 13 }), foregroundStyle(soft), lineLimit(1)]}>{props.next}</Text>
  ) : null;

  if (env.widgetFamily === 'systemMedium') {
    const words = (
      <VStack alignment={side} spacing={3}>
        {title}
        {status}
        {next}
      </VStack>
    );
    return (
      <HStack spacing={16} modifiers={[containerBackground(background, 'widget'), widgetURL('muraja3a://')]}>
        {props.rtl ? ring : words}
        <Spacer />
        {props.rtl ? words : ring}
      </HStack>
    );
  }

  return (
    <VStack alignment={side} spacing={6} modifiers={[containerBackground(background, 'widget'), widgetURL('muraja3a://')]}>
      <HStack>
        {props.rtl ? ring : <Spacer />}
        {props.rtl ? <Spacer /> : ring}
      </HStack>
      <Spacer />
      {title}
      {status}
      {next}
    </VStack>
  );
};

export default createWidget('WirdWidget', WirdWidget, emptyWirdProps);
