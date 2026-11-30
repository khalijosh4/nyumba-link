import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { APP_SCHEME } from '../config';
import { useAuth } from '../context/AuthContext';
import { getTabIconName } from './tabIcons';
import { useStyles } from '../theme/responsive';
import { COLORS } from '../theme/tokens';

import AuthScreen from '../screens/auth/AuthScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import VerifyEmailScreen from '../screens/auth/VerifyEmailScreen';
import HomeScreen from '../screens/home/HomeScreen';
import BrowseScreen from '../screens/listings/BrowseScreen';
import ListingDetailsScreen from '../screens/listings/ListingDetailsScreen';
import BookingsScreen from '../screens/bookings/BookingsScreen';
import FavouritesScreen from '../screens/listings/FavouritesScreen';
import AccountScreen from '../screens/account/AccountScreen';
import ProfileEditScreen from '../screens/account/ProfileEditScreen';
import ChangePasswordScreen from '../screens/account/ChangePasswordScreen';
import PaymentsScreen from '../screens/account/PaymentsScreen';
import SearchAlertsScreen from '../screens/account/SearchAlertsScreen';
import NotificationsScreen from '../screens/account/NotificationsScreen';
import MyListingsScreen from '../screens/landlord/MyListingsScreen';
import PostListingScreen from '../screens/landlord/PostListingScreen';
import AdminScreen from '../screens/admin/AdminScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.danger,
  },
};

const linking = {
  prefixes: [`${APP_SCHEME}://`],
  config: {
    screens: {
      Auth: {
        screens: {
          ResetPassword: 'reset-password',
          VerifyEmail: 'verify-email',
        },
      },
      App: 'app',
    },
  },
};

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Auth" component={AuthScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
    </Stack.Navigator>
  );
}

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="ListingDetails" component={ListingDetailsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
    </Stack.Navigator>
  );
}

function BrowseStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Browse" component={BrowseScreen} />
      <Stack.Screen name="ListingDetails" component={ListingDetailsScreen} />
    </Stack.Navigator>
  );
}

function BookingsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Bookings" component={BookingsScreen} />
      <Stack.Screen name="ListingDetails" component={ListingDetailsScreen} />
    </Stack.Navigator>
  );
}

function SavedStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Saved" component={FavouritesScreen} />
      <Stack.Screen name="ListingDetails" component={ListingDetailsScreen} />
    </Stack.Navigator>
  );
}

function AccountStack() {
  const { canManageListings, isAdmin } = useAuth();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Account" component={AccountScreen} />
      <Stack.Screen name="ProfileEdit" component={ProfileEditScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Payments" component={PaymentsScreen} />
      <Stack.Screen name="SearchAlerts" component={SearchAlertsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      {canManageListings ? (
        <>
          <Stack.Screen name="MyListings" component={MyListingsScreen} />
          <Stack.Screen name="PostListing" component={PostListingScreen} />
        </>
      ) : null}
      {isAdmin ? <Stack.Screen name="Admin" component={AdminScreen} /> : null}
    </Stack.Navigator>
  );
}

function MainTabs() {
  const styles = useStyles((theme, r) => ({
    tabBar: {
      height: r.touchTarget + (r.isTablet ? 20 : 26),
      paddingTop: r.rs(4),
      paddingBottom: r.isTablet ? r.rs(6) : r.rs(10),
      borderTopColor: theme.border,
      backgroundColor: theme.surface,
      elevation: 8,
    },
    label: { fontSize: r.rf(r.isTablet ? 13 : 11), fontWeight: '700' },
    item: { maxWidth: r.isTablet ? 180 : undefined },
  }));

  const icon = ({ color, size, focused, route }) => {
    const iconName = getTabIconName(route);
    return (
      <MaterialCommunityIcons
        name={focused ? iconName.replace('-outline', '') : iconName}
        size={size || 22}
        color={color}
      />
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textFaint,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
        tabBarIcon: (props) => icon(props),
        tabBarTestID: `tab-${route.name}`,
      })}
    >
      <Tab.Screen name="Discover" component={HomeStack} />
      <Tab.Screen name="Browse" component={BrowseStack} />
      <Tab.Screen name="Bookings" component={BookingsStack} />
      <Tab.Screen name="Saved" component={SavedStack} />
      <Tab.Screen name="Account" component={AccountStack} />
    </Tab.Navigator>
  );
}

function Splash() {
  return (
    <View style={splashStyles.root}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={splashStyles.text}>Loading NyumbaLink…</Text>
    </View>
  );
}

const splashStyles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
  text: { marginTop: 12, color: COLORS.textMuted },
});

export default function AppNavigator() {
  const { isLoggedIn, loading } = useAuth();

  if (loading) return <Splash />;

  return (
    <NavigationContainer linking={linking} theme={theme}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {isLoggedIn ? (
          <Stack.Screen name="App" component={MainTabs} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
