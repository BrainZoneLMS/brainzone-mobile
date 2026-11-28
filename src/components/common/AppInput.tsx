import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { COLORS, RADIUS } from '../../theme/tokens';
import { AppIcon, AppIconName } from './AppIcon';

interface AppInputProps extends TextInputProps {
  label?: string;
  leadingIcon?: AppIconName;
  isPassword?: boolean;
  errorText?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  leadingIcon,
  isPassword = false,
  errorText,
  containerStyle,
  multiline,
  style,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={[styles.field, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          multiline && styles.inputWrapMultiline,
          focused && styles.inputWrapFocused,
          Boolean(errorText) && styles.inputWrapError,
        ]}
      >
        {leadingIcon ? (
          <View style={styles.leading}>
            <AppIcon name={leadingIcon} size={17} color={COLORS.ink300} />
          </View>
        ) : null}

        <TextInput
          placeholderTextColor={COLORS.ink300}
          secureTextEntry={isPassword && !showPassword}
          multiline={multiline}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            leadingIcon ? styles.inputWithLeading : undefined,
            isPassword ? styles.inputWithTrailing : undefined,
            style,
          ]}
          {...rest}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            style={styles.trailing}
            hitSlop={8}
          >
            <AppIcon name={showPassword ? 'eyeOff' : 'eye'} size={18} color={COLORS.ink500} />
          </Pressable>
        ) : null}
      </View>
      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink700,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.line200,
    backgroundColor: COLORS.bgSoft,
    paddingHorizontal: 12,
  },
  inputWrapMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  inputWrapFocused: {
    borderColor: COLORS.red500,
    backgroundColor: COLORS.white,
  },
  inputWrapError: {
    borderColor: COLORS.red500,
  },
  leading: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: COLORS.ink900,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 90,
    textAlignVertical: 'top',
    paddingVertical: 2,
  },
  inputWithLeading: {
    paddingLeft: 0,
  },
  inputWithTrailing: {
    paddingRight: 8,
  },
  trailing: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 12,
    color: COLORS.red600,
    marginTop: 5,
    fontWeight: '600',
  },
});
