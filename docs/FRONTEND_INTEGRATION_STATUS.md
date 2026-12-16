# Frontend Integration Status

## Ready

- Login uses `POST /api/auth/login`.
- Registration uses `POST /api/auth/register`.
- Session restoration uses `GET /api/auth/me`.
- Logout uses `POST /api/auth/logout`.
- Google sign-in starts at `GET /api/auth/google` and returns through the
  configured Google OAuth callback.
- Password changes require an emailed one-time code before the new password is
  saved.
- Authentication uses the backend HttpOnly `community.sid` cookie through Axios
  with `withCredentials: true`.
- Protected routes wait for session verification before showing account settings.
- Public profile lookup reads the user's username, avatar, bio, and join date
  from MongoDB. Authenticated users can update those profile fields in settings.
- The For You feed displays public posts from all communities; Following
  displays posts from communities the signed-in user has joined. Posts may be
  created in a community without joining it, or published directly to a profile.
- Community discovery, details, membership, creation, editing, and deletion use
  the backend. Deleting a community also removes its posts, comments, votes, and
  memberships.
- Community creators can moderate posts in their community, and post owners can
  remove their own posts.
- Post comments and arbitrarily nested replies use the backend comment API.
- The signed-in profile owner can request an AI summary of up to 30 recent
  authored posts. The summary is generated on demand, rate-limited, and not
  stored.
- Backend error messages and validation messages are displayed on login and
  registration forms.
- The frontend Vite development server proxies `/api` to
  `http://localhost:5000`.

## Preserved pages

These routes remain available with their Clauddit visual direction:

- `/login`
- `/register`
- `/profile`
- `/settings` and `/settings/profile`

The profile page displays real profile details, post/comment/community counts,
and follower/following totals. Posts, comments, and joined communities load from
the backend. Authenticated users can follow or unfollow other profiles.

## Placeholders

The following routes remain in the router but are intentionally minimal:

- `/search`

They use the shared `FeaturePlaceholder` component and do not contain fake
results or local follow state.

## Backend endpoints connected

| Method | Endpoint | Frontend usage |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Registration |
| `POST` | `/api/auth/login` | Login |
| `POST` | `/api/auth/logout` | Logout |
| `GET` | `/api/auth/me` | Session restoration |
| `GET` | `/api/auth/google` | Start Google OAuth |
| `GET` | `/api/auth/google/callback` | Complete Google OAuth |
| `POST` | `/api/auth/password-change/request-otp` | Email password-change code |
| `POST` | `/api/auth/password-change/confirm` | Verify code and change password |
| `GET` | `/api/users/:username` | Public profile |
| `GET` | `/api/users/:username/comments` | Public profile comments |
| `GET` | `/api/users/:username/communities` | Public joined communities |
| `GET` | `/api/users/:username/followers` | Public follower list |
| `GET` | `/api/users/:username/following` | Public following list |
| `POST` / `DELETE` | `/api/users/:username/follow` | Follow or unfollow a profile |
| `PATCH` | `/api/users/me` | Update authenticated user's username, bio, and avatar |
| `GET` | `/api/v1/feed?tab=for-you\|following` | For You and Following feeds |
| `POST` | `/api/v1/posts` | Create a profile post without a community |
| `GET` | `/api/v1/users/:username/posts` | List a user's posts on their profile |
| `POST` | `/api/v1/users/me/posts/summary` | Generate a private summary of the signed-in user's recent posts |
| `GET` | `/api/v1/communities` | Community directory |
| `GET` | `/api/v1/communities/:name` | Community details |
| `POST` | `/api/v1/communities` | Create a community |
| `PATCH` / `DELETE` | `/api/v1/communities/:name` | Update or delete a community |
| `PUT` / `DELETE` | `/api/v1/communities/:name/membership` | Join or leave a community |
| `GET` / `POST` | `/api/v1/communities/:name/posts` | List or create community posts |
| `GET` | `/api/v1/posts/:postId` | Load a post |
| `POST` | `/api/comments` | Create a comment or nested reply |
| `GET` | `/api/comments/posts/:postId` | List top-level comments |
| `GET` | `/api/comments/:id/replies` | List replies to a comment |
| `POST` / `DELETE` | `/api/votes` and `/api/votes/:targetType/:targetId` | Vote on posts |

## Backend endpoints still required

The backend currently does not expose endpoints for:
- Search
- Privacy preferences, connected accounts, or session management

The frontend leaves controls for these areas disabled or displays an empty
state instead of claiming that data was saved.

## Removed mock data

- `frontend/src/features/profile/data/mockprofile.ts`
- Mock search posts, users, and communities
- Seed communities, sample posts, and local-storage post/community/comment fallbacks
- Anonymous guest names stored in `sessionStorage`

## Validation

The frontend build/lint and backend build pass. Targeted backend lint passes
for the changed auth and profile modules. Full backend lint still reports an
unused `_next` parameter in the existing `src/middleware/errorHandler.ts`.

The main build commands are:

```powershell
cd frontend
npm run build

cd ..\backend
npm run build
```

Real registration, login, and session persistence require a running MongoDB
instance and a configured backend `.env` file. The frontend itself does not
store session tokens or trusted authentication state in browser storage.

AI summaries require `GEMINI_API_KEY` in the backend environment.
`GEMINI_MODEL` is optional and defaults to `gemini-3.8-flash`. Post titles, post
text, and link domains are sent to Google Gemini only after the user requests a
summary; the app does not persist the generated summary. Google may use prompts
and responses from free-tier AI Studio projects to improve its products. Avoid
using this feature for sensitive posts unless your project's data-use terms are
appropriate.

