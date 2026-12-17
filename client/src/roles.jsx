/**
 * THE client role registry. Each role gets a home page and a list of pages.
 * Pages with nav:true appear in the top menu. To add a new kind of user:
 *   1. add the role on the server (server/src/core/roles.js)
 *   2. create pages under src/pages/<role>/
 *   3. add an entry below. Nothing else changes.
 */
import FarmerHome from './pages/farmer/FarmerHome.jsx';
import NewApplication from './pages/farmer/NewApplication.jsx';
import ApplicationDetail from './pages/shared/ApplicationDetail.jsx';
import Queue from './pages/lender/Queue.jsx';
import Review from './pages/lender/Review.jsx';
import Tasks from './pages/agent/Tasks.jsx';
import Users from './pages/admin/Users.jsx';
import Audit from './pages/admin/Audit.jsx';

export const roleConfig = {
  farmer: {
    home: '/loans',
    pages: [
      { path: '/loans', label: 'My loans', element: <FarmerHome />, nav: true },
      { path: '/apply', label: 'Apply for a loan', element: <NewApplication />, nav: true },
      { path: '/loans/:id', element: <ApplicationDetail /> },
    ],
  },
  lender: {
    home: '/queue',
    pages: [
      { path: '/queue', label: 'Applications', element: <Queue />, nav: true },
      { path: '/queue/:id', element: <Review /> },
      { path: '/field-checks', label: 'Field checks', element: <Tasks readOnly />, nav: true },
    ],
  },
  agent: {
    home: '/tasks',
    pages: [{ path: '/tasks', label: 'Field tasks', element: <Tasks />, nav: true }],
  },
  admin: {
    home: '/users',
    pages: [
      { path: '/users', label: 'People', element: <Users />, nav: true },
      { path: '/audit', label: 'Audit log', element: <Audit />, nav: true },
      { path: '/queue', label: 'Applications', element: <Queue />, nav: true },
      { path: '/queue/:id', element: <Review readOnly /> },
    ],
  },
};
