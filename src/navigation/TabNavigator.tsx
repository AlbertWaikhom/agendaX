import React from 'react';
import {
  createNavigatorFactory,
  TabRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import { AppShell } from '../components/shell/AppShell';
import { WorkspaceRouteName } from '../components/shell/CollapsibleSidebar';

import { DashboardScreen } from '../screens/home/DashboardScreen';
import { TasksScreen } from '../screens/tasks/TasksScreen';
import { EventsScreen } from '../screens/events/EventsScreen';
import { ExpensesScreen } from '../screens/expenses/ExpensesScreen';
import { UrlsScreen } from '../screens/urls/UrlsScreen';
import { NotepadScreen } from '../screens/notepad/NotepadScreen';
import { AlarmsScreen } from '../screens/alarms/AlarmsScreen';
import { ReportsScreen } from '../screens/reports/ReportsScreen';
import { MoreScreen } from '../screens/more/MoreScreen';

export type RootTabParamList = {
  Home: undefined;
  Tasks: undefined;
  Events: undefined;
  Expenses: undefined;
  URLs: undefined;
  Notepad: undefined;
  Alarms: undefined;
  Reports: undefined;
  More: undefined;
};

function PlanoraWorkspaceNavigator({ children, initialRouteName }: any) {
  const { state, descriptors, navigation, NavigationContent } = useNavigationBuilder(
    TabRouter,
    {
      children,
      initialRouteName,
    }
  );

  const activeRoute = state.routes[state.index];
  const activeRouteName = activeRoute?.name || 'Home';

  return (
    <NavigationContent>
      <AppShell
        activeRoute={activeRouteName}
        onNavigate={(routeName: WorkspaceRouteName) => {
          navigation.navigate(routeName);
        }}
      >
        {descriptors[activeRoute.key]?.render()}
      </AppShell>
    </NavigationContent>
  );
}

const createPlanoraNavigator = createNavigatorFactory(PlanoraWorkspaceNavigator);
const WorkspaceNav = createPlanoraNavigator();

export const TabNavigator: React.FC = () => {
  return (
    <WorkspaceNav.Navigator initialRouteName="Home">
      <WorkspaceNav.Screen name="Home" component={DashboardScreen} />
      <WorkspaceNav.Screen name="Tasks" component={TasksScreen} />
      <WorkspaceNav.Screen name="Events" component={EventsScreen} />
      <WorkspaceNav.Screen name="Expenses" component={ExpensesScreen} />
      <WorkspaceNav.Screen name="URLs" component={UrlsScreen} />
      <WorkspaceNav.Screen name="Notepad" component={NotepadScreen} />
      <WorkspaceNav.Screen name="Alarms" component={AlarmsScreen} />
      <WorkspaceNav.Screen name="Reports" component={ReportsScreen} />
      <WorkspaceNav.Screen name="More" component={MoreScreen} />
    </WorkspaceNav.Navigator>
  );
};
