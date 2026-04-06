import React from 'react';
import { Text as RNText, TextProps as RNTextProps, TextInput as RNTextInput, TextInputProps as RNTextInputProps, StyleSheet, TextStyle } from 'react-native';

const getFontFamily = (style: TextStyle) => {
  let fontFamily = 'DMSans_400Regular';
  const fontWeight = style.fontWeight;
  const isItalic = style.fontStyle === 'italic';

  if (style.fontFamily) {
    return style.fontFamily;
  }

  if (fontWeight === 'bold' || fontWeight === '700' || fontWeight === '800' || fontWeight === '900') {
    fontFamily = isItalic ? 'DMSans_700Bold_Italic' : 'DMSans_700Bold';
  } else if (fontWeight === '500' || fontWeight === '600') {
    fontFamily = isItalic ? 'DMSans_500Medium_Italic' : 'DMSans_500Medium';
  } else if (isItalic) {
    fontFamily = 'DMSans_400Regular_Italic';
  }

  return fontFamily;
};

export interface TextProps extends RNTextProps {
  children?: React.ReactNode;
}

export const Text: React.FC<TextProps> = React.forwardRef((props, ref) => {
  const { style, ...rest } = props;
  const flattenedStyle = (StyleSheet.flatten(style || {}) || {}) as TextStyle;
  const fontFamily = getFontFamily(flattenedStyle);

  return (
    <RNText ref={ref as any} {...rest} style={[style, { fontFamily }]}>
      {props.children}
    </RNText>
  );
});

export interface TextInputProps extends RNTextInputProps {}

export const TextInput: React.FC<TextInputProps> = React.forwardRef((props, ref) => {
  const { style, ...rest } = props;
  const flattenedStyle = (StyleSheet.flatten(style || {}) || {}) as TextStyle;
  const fontFamily = getFontFamily(flattenedStyle);

  return (
    <RNTextInput ref={ref as any} {...rest} style={[style, { fontFamily }]} />
  );
});
