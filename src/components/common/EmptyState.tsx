import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/tokens';
import { AppIcon, AppIconName } from './AppIcon';

interface EmptyStateProps {
  icon?: AppIconName;
  title: string;
  description?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'search',
  title,
  description,
}) => {
  return (
    <View style={styles.container}>
      <AppIcon name={icon} size={34} color={COLORS.ink300} />
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
  },
  title: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink900,
    marginBottom: 4,
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    color: COLORS.ink500,
    textAlign: 'center',
    lineHeight: 19,
  },
});
