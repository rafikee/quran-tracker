import { Gauge, HStack, Image, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  layoutPriority,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  scaleEffect,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import { emptyWirdProps, type WirdWidgetItem, type WirdWidgetProps } from './types';

/**
 * Home screen and Lock Screen widget. It leads with what to review next, in
 * the mushaf's naskh when that is an Arabic surah name, with today's progress
 * as a ring and the pages left underneath. It runs on its own, away from the
 * app, so it may only use what is passed in and the SwiftUI pieces above.
 * Tapping it opens the reader on the next item.
 */
const WirdWidget = (props: WirdWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const accent = dark ? '#5FBF9A' : '#1F6B52';
  const soft = dark ? '#A7A59C' : '#6E6A61';
  const faint = dark ? '#6F6D66' : '#A8A397';
  const background = dark ? '#1A1E1B' : '#FBF8F0';
  // The Hafs naskh, bundled into the widget by plugins/withWidgetFont.js.
  const NASKH = 'KFGQPCHAFSUthmanicScript-Regula';
  const complete = props.state === 'done';
  const progress = complete ? 1 : props.total > 0 ? props.done / props.total : 0;
  const side = props.rtl ? 'trailing' : 'leading';
  const family = env.widgetFamily;

  if (family === 'accessoryInline') {
    return <Text>{props.inline}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <Gauge
        value={progress}
        currentValueLabel={complete ? <Image systemName="checkmark" /> : <Text>{`${props.left}`}</Text>}
        modifiers={[gaugeStyle('circularCapacity'), widgetURL(props.url)]}
      />
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <HStack modifiers={[widgetURL(props.url)]}>
        {props.rtl ? <Spacer /> : null}
        <VStack alignment={side} spacing={1}>
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), lineLimit(1)]}>{props.title}</Text>
          <Text modifiers={[font({ size: 16, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.rect}</Text>
          {props.count ? <Text modifiers={[font({ size: 13 }), lineLimit(1)]}>{props.count}</Text> : null}
        </VStack>
        {props.rtl ? null : <Spacer />}
      </HStack>
    );
  }

  // The gauge draws no label of its own at this size, so the check sits over it.
  const ring = (
    <ZStack modifiers={[frame({ width: 36, height: 36 })]}>
      <Gauge value={progress} modifiers={[gaugeStyle('circularCapacity'), tint(accent), scaleEffect(0.7)]} />
      {complete ? <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(accent)]}>✓</Text> : null}
    </ZStack>
  );
  const title = (
    <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.8)]}>
      {props.title}
    </Text>
  );
  const top = (
    <HStack spacing={6}>
      {props.rtl ? ring : title}
      <Spacer minLength={0} />
      {props.rtl ? title : ring}
    </HStack>
  );
  // A surah name is one line that may shrink; a message may take two.
  const headline = props.naskh ? (
    // The face carries a tall line box; give some of it back so the name keeps its size.
    <Text modifiers={[font({ family: NASKH, size: 30 }), lineLimit(1), minimumScaleFactor(0.6), padding({ vertical: -8 })]}>
      {props.headline}
    </Text>
  ) : (
    <Text
      modifiers={[
        font({ size: props.state === 'next' ? 22 : 17, weight: 'bold' }),
        lineLimit(2),
        minimumScaleFactor(0.7),
        multilineTextAlignment(side),
        fixedSize({ horizontal: false, vertical: true }),
      ]}>
      {props.headline}
    </Text>
  );
  const sub = props.sub ? (
    <Text modifiers={[font({ size: 12 }), foregroundStyle(soft), lineLimit(1)]}>{props.sub}</Text>
  ) : null;
  const count = props.count ? (
    <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(accent), lineLimit(1)]}>{props.count}</Text>
  ) : null;

  /** One line of the list: the name at the start, its pages or a check at the end. */
  const row = (item: WirdWidgetItem, index: number, checks: boolean) => {
    const name = item.naskh ? (
      <Text
        modifiers={[
          font({ family: NASKH, size: 20 }),
          foregroundStyle(item.done ? soft : dark ? '#F1EEE6' : '#1D1C1A'),
          lineLimit(1),
          layoutPriority(1),
          padding({ vertical: -6 }),
        ]}>
        {item.name}
      </Text>
    ) : (
      <Text modifiers={[font({ size: 15, weight: 'medium' }), foregroundStyle(item.done ? soft : dark ? '#F1EEE6' : '#1D1C1A'), lineLimit(1), layoutPriority(1)]}>
        {item.name}
      </Text>
    );
    const pages = item.pages ? (
      <Text modifiers={[font({ size: 12 }), monospacedDigit(), foregroundStyle(soft), lineLimit(1)]}>{item.pages}</Text>
    ) : null;
    const mark = checks ? (
      <Image
        systemName={item.done ? 'checkmark.circle.fill' : 'circle'}
        color={item.done ? accent : faint}
        size={15}
      />
    ) : null;
    return (
      <HStack key={`${index}`} spacing={6}>
        {props.rtl ? mark : name}
        {props.rtl ? pages : null}
        <Spacer minLength={0} />
        {props.rtl ? null : pages}
        {props.rtl ? name : mark}
      </HStack>
    );
  };

  if (family === 'systemMedium') {
    const block = (
      <VStack alignment={side} spacing={2} modifiers={[frame({ width: 132 })]}>
        {top}
        <Spacer minLength={0} />
        {headline}
        {sub}
        <Spacer minLength={0} />
        {count}
      </VStack>
    );
    // What comes next, or what was done once the day is complete.
    const upcoming = (complete ? props.items : props.items.filter((x) => !x.done)).slice(0, 3);
    const list = (
      <VStack alignment={side} spacing={7}>
        {/* Holds the full width, so the block keeps its side when there is nothing to list. */}
        <HStack>
          <Spacer />
        </HStack>
        <Spacer minLength={0} />
        {upcoming.map((item, i) => row(item, i, complete))}
        <Spacer minLength={0} />
      </VStack>
    );
    return (
      <HStack spacing={14} modifiers={[containerBackground(background, 'widget'), widgetURL(props.url)]}>
        {props.rtl ? list : block}
        {props.rtl ? block : list}
      </HStack>
    );
  }

  if (family === 'systemLarge') {
    return (
      <VStack alignment={side} spacing={3} modifiers={[containerBackground(background, 'widget'), widgetURL(props.url)]}>
        {top}
        {headline}
        <HStack spacing={8}>
          {props.rtl ? <Spacer /> : sub}
          {props.rtl ? count : null}
          {props.rtl ? null : count}
          {props.rtl ? sub : <Spacer />}
        </HStack>
        <VStack alignment={side} spacing={9} modifiers={[padding({ top: 12 })]}>
          {props.items.slice(0, 7).map((item, i) => row(item, i, true))}
        </VStack>
        <Spacer />
      </VStack>
    );
  }

  return (
    <VStack alignment={side} spacing={2} modifiers={[containerBackground(background, 'widget'), widgetURL(props.url)]}>
      {top}
      <Spacer minLength={0} />
      {headline}
      {sub}
      <Spacer minLength={0} />
      {count}
    </VStack>
  );
};

export default createWidget('WirdWidget', WirdWidget, emptyWirdProps);
