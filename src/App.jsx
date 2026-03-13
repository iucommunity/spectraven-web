import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import AuthLayout from './components/layout/AuthLayout'

// Auth
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import VerifyPage from './pages/auth/VerifyPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'

// Profile
import ProfileCompletePage from './pages/profile/ProfileCompletePage'
import MyProfilePage from './pages/profile/MyProfilePage'
import EditProfilePage from './pages/profile/EditProfilePage'
import BrowseProfilePage from './pages/profile/BrowseProfilePage'

// Events
import MyEventsPage from './pages/events/MyEventsPage'
import CreateEventPage from './pages/events/CreateEventPage'
import EventDetailPage from './pages/events/EventDetailPage'
import BrowseEventPage from './pages/events/BrowseEventPage'

// Explore
import ExploreEventsPage from './pages/explore/ExploreEventsPage'

// Marketplace
import MarketplacePage from './pages/marketplace/MarketplacePage'
import VenueListPage from './pages/marketplace/VenueListPage'
import VenueDetailPage from './pages/marketplace/VenueDetailPage'
import CateringListPage from './pages/marketplace/CateringListPage'
import CateringDetailPage from './pages/marketplace/CateringDetailPage'
import DecorationListPage from './pages/marketplace/DecorationListPage'
import DecorationDetailPage from './pages/marketplace/DecorationDetailPage'
import BookingRequestPage from './pages/marketplace/BookingRequestPage'
import BookingDetailPage from './pages/marketplace/BookingDetailPage'
import VendorRegistrationPage from './pages/marketplace/vendor/VendorRegistrationPage'
import VendorDashboardPage from './pages/marketplace/vendor/VendorDashboardPage'

// Chat
import ChatPage from './pages/chat/ChatPage'

// Video
import VideoFeedPage from './pages/video/VideoFeedPage'
import UploadVideoPage from './pages/video/UploadVideoPage'
import VideoViewerPage from './pages/video/VideoViewerPage'

// Booking
import BookingPage from './pages/booking/BookingPage'

// Other
import InvitationsPage from './pages/invitations/InvitationsPage'
import TicketsPage from './pages/tickets/TicketsPage'
import BillingPage from './pages/billing/BillingPage'
import TransactionHistoryPage from './pages/transactions/TransactionHistoryPage'
import NotificationsPage from './pages/notifications/NotificationsPage'
import ContactsPage from './pages/contacts/ContactsPage'
import SearchUsersPage from './pages/search/SearchUsersPage'

export default function App() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route element={<AuthLayout />}>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/verify" element={<VerifyPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      {/* Profile complete (no sidebar layout) */}
      <Route path="/profile-complete" element={<ProfileCompletePage />} />

      {/* App routes (authenticated with sidebar) */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/events" replace />} />
        <Route path="/events" element={<MyEventsPage />} />
        <Route path="/events/create" element={<CreateEventPage />} />
        <Route path="/events/:id" element={<EventDetailPage />} />
        <Route path="/events/browse/:id" element={<BrowseEventPage />} />
        <Route path="/explore" element={<ExploreEventsPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/marketplace/venues" element={<VenueListPage />} />
        <Route path="/marketplace/venues/:id" element={<VenueDetailPage />} />
        <Route path="/marketplace/caterings" element={<CateringListPage />} />
        <Route path="/marketplace/caterings/:id" element={<CateringDetailPage />} />
        <Route path="/marketplace/decorations" element={<DecorationListPage />} />
        <Route path="/marketplace/decorations/:id" element={<DecorationDetailPage />} />
        <Route path="/marketplace/booking/:type/:id" element={<BookingRequestPage />} />
        <Route path="/marketplace/vendor/register" element={<VendorRegistrationPage />} />
        <Route path="/marketplace/vendor/dashboard" element={<VendorDashboardPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:roomId" element={<ChatPage />} />
        <Route path="/videos" element={<VideoFeedPage />} />
        <Route path="/videos/upload" element={<UploadVideoPage />} />
        <Route path="/videos/:id" element={<VideoViewerPage />} />
        <Route path="/invitations" element={<InvitationsPage />} />
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/booking/:id" element={<BookingDetailPage />} />
        <Route path="/billing" element={<BillingPage />} />
        <Route path="/transactions" element={<TransactionHistoryPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/search" element={<SearchUsersPage />} />
        <Route path="/profile" element={<MyProfilePage />} />
        <Route path="/profile/edit" element={<EditProfilePage />} />
        <Route path="/users/:userId" element={<BrowseProfilePage />} />
      </Route>
    </Routes>
  )
}
