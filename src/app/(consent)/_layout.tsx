import { Stack } from 'expo-router';

/**
 * The 18+ confirmation for new Google or Apple accounts (#203). The root
 * navigator only puts this group in the tree while confirmation is needed,
 * and keeps the app group out of it until then.
 */
export const unstable_settings = {
  initialRouteName: 'age',
};

export default function ConsentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="age" />
    </Stack>
  );
}
