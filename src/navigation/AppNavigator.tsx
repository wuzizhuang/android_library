import React from "react";
import {
  NavigationContainer,
  DefaultTheme,
  type NavigatorScreenParams,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { colors } from "../theme";
import { AppointmentsScreen } from "../screens/AppointmentsScreen";
import { BooksScreen } from "../screens/BooksScreen";
import { BookDetailScreen } from "../screens/BookDetailScreen";
import { FinesScreen } from "../screens/FinesScreen";
import { ForgotPasswordScreen } from "../screens/ForgotPasswordScreen";
import { HelpFeedbackScreen } from "../screens/HelpFeedbackScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { LoanTrackingScreen } from "../screens/LoanTrackingScreen";
import { MyScreen } from "../screens/MyScreen";
import { NotificationsScreen } from "../screens/NotificationsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { RecommendationsScreen } from "../screens/RecommendationsScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import { ReservationsScreen } from "../screens/ReservationsScreen";
import { SeatReservationsScreen } from "../screens/SeatReservationsScreen";
import { ShelfScreen } from "../screens/ShelfScreen";

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  BookDetail: { bookId: number };
  Shelf: undefined;
  LoanTracking: { loanId: number };
  Reservations: { highlightId?: number } | undefined;
  Fines: { highlightId?: number } | undefined;
  Notifications: undefined;
  HelpFeedback: { highlightId?: number } | undefined;
  Profile: undefined;
  Appointments: { highlightId?: number } | undefined;
  Recommendations: { highlightId?: number } | undefined;
  SeatReservations: { highlightId?: number } | undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  BooksTab: undefined;
  MyTab: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingTop: 6,
          paddingBottom: 10,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ title: "Home", tabBarLabel: "首页" }}
      />
      <Tab.Screen
        name="BooksTab"
        component={BooksScreen}
        options={{ title: "Books", tabBarLabel: "图书" }}
      />
      <Tab.Screen
        name="MyTab"
        component={MyScreen}
        options={{ title: "My", tabBarLabel: "我的" }}
      />
    </Tab.Navigator>
  );
}

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.surface,
    border: colors.border,
    text: colors.text,
    primary: colors.primary,
  },
};

export function AppNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.text,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ title: "登录" }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ title: "注册" }}
        />
        <Stack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
          options={{ title: "找回密码" }}
        />
        <Stack.Screen
          name="BookDetail"
          component={BookDetailScreen}
          options={{ title: "图书详情" }}
        />
        <Stack.Screen
          name="Shelf"
          component={ShelfScreen}
          options={{ title: "我的书架" }}
        />
        <Stack.Screen
          name="LoanTracking"
          component={LoanTrackingScreen}
          options={{ title: "借阅追踪" }}
        />
        <Stack.Screen
          name="Reservations"
          component={ReservationsScreen}
          options={{ title: "我的预约" }}
        />
        <Stack.Screen
          name="Fines"
          component={FinesScreen}
          options={{ title: "我的罚款" }}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ title: "我的通知" }}
        />
        <Stack.Screen
          name="HelpFeedback"
          component={HelpFeedbackScreen}
          options={{ title: "帮助与反馈" }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ title: "个人资料" }}
        />
        <Stack.Screen
          name="Appointments"
          component={AppointmentsScreen}
          options={{ title: "服务预约" }}
        />
        <Stack.Screen
          name="SeatReservations"
          component={SeatReservationsScreen}
          options={{ title: "座位预约" }}
        />
        <Stack.Screen
          name="Recommendations"
          component={RecommendationsScreen}
          options={{ title: "推荐动态" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
