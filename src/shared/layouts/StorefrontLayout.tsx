import { Outlet } from 'react-router-dom';
import { StorefrontNavigation } from './StorefrontNavigation';
import { CustomerChatWidget } from '../../features/storefront/chat';

export function StorefrontLayout() {
  return (
    <>
      <StorefrontNavigation />
      <Outlet />
      <CustomerChatWidget />
    </>
  );
}
