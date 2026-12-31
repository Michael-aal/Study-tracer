# UI icon audit

The shared renderer uses local SVG path data from [Lucide](https://lucide.dev/icons). The source license is in `assets/lucide-LICENSE.txt`. Icons render at 16, 20, or 24px with the shared 1.8px stroke. The shared navigation controls have accessible labels; decorative SVGs are hidden from assistive technology.

| Page or area | Purpose | Icon | Previous issue / resolution |
| --- | --- | --- | --- |
| Shared navigation, all app routes | Dashboard | `layout-dashboard` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, AI Tutor and learning | AI learning | `brain` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, subjects and scores | Course and subject navigation | `book-open` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, reports | Score trends | `chart-no-axes-column-increasing` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, account settings | Settings | `settings` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, account/profile references | User | `user-round` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, support | Messages | `messages-square` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, educational videos | Video | `video` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, English Studio | Language | `languages` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, exam simulator | Time | `clock-3` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, Level Up | Progress | `trending-up` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, Memory Mastery | Recall | `brain` | Uses the same education icon family as AI learning. |
| Shared navigation, university dashboard | Institution | `graduation-cap` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, sign out | Sign out | `log-out` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, mobile menu | Open menu | `menu` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, all pages | Theme control | `sun-moon` | Gives the theme control a single recognizable appearance. |
| Shared navigation, notifications | Notifications | `bell` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, quizzes | Quiz | `clipboard-list` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, Study Planner | Calendar | `calendar-days` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, Notes | Notes | `notebook-pen` | Replaced hand-built nav glyph with the shared set. |
| Shared navigation, Focus Shield | Focus | `target` | Replaced hand-built nav glyph with the shared set. |
| AI Tutor prompt cards | Explain a topic | `target` | Added the missing Lucide path so the card no longer falls back to a book glyph. |
| AI Tutor prompt cards | Work through an example | `calculator` | Added the missing Lucide path so the card no longer falls back to a book glyph. |
| AI Tutor prompt cards | Homework and notes | `book-open` | Uses the shared education icon for reading and study material. |
| AI Tutor composer | Attach study notes | `paperclip` | Replaced custom inline SVG; button retains its accessible label. |
| AI Tutor composer | Voice input | `mic` | Replaced custom inline SVG; button retains its accessible label. |
| AI Tutor composer | Send message | `send` | Replaced custom inline SVG; button retains its accessible label. |
| Shared navigation and actions | Arrow | `arrow-right` | Standardized directional action glyph. |
| Shared dialogs and panels | Close | `x` | Standardized close glyph. |
| Shared data views | Refresh | `refresh-cw` | Standardized refresh glyph. |
| Shared results and status | Check | `check` | Standardized success glyph. |
| Shared learning tools | Highlight | `sparkles` | Standardized learning highlight glyph. |
| Shared menus | More options | `ellipsis` | Standardized overflow glyph. |
| Challenges and achievements | Trophy | `trophy` | Replaced hand-built achievement glyph. |
| PWA install action | Install/download | `download` | Replaced hand-built install glyph. |

The rest of the app keeps its existing controls and behavior. Inline icons outside the shared navigation and AI Tutor composer remain a follow-up audit item; this audit does not claim every legacy inline SVG was converted.
