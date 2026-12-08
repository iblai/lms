# Discover

**Sidebar › Discover** · `/platform/<tenant>/discover`

Discover ("Explore Content") is the catalog. Use it to find courses, programs and pathways, search by keyword, and narrow results with filters. The sidebar's **Courses**, **Programs** and **Pathways** items open the same page with filters already applied.

![Discover catalog](images/03-discover/discover-catalog.jpg)

## Layout

- **Filter panel** (left): collapsible facet groups. Each option shows a count of matching items.
- **Active filters** (top of results): every applied filter shows as a chip. Select **×** on a chip to remove it.
- **Results grid**: content cards with a type badge (**COURSE**, **PROGRAM** or **PATHWAY**), an **Enrolled** or **Recommended** badge, and the title. Select a card to open its [course page](04-course-pages.md).
- **Pagination**: **Previous**, page numbers and **Next**.

## Filters

![Filter facets expanded](images/03-discover/filters-expanded.jpg)

| Facet           | Filters by                                                                        |
| --------------- | --------------------------------------------------------------------------------- |
| **Access**      | **Enrolled** (content you are in) or **Recommended** (content recommended to you) |
| **Content**     | Content type: Courses, Programs, Pathways                                         |
| **Language**    | Course language, for example _En_                                                 |
| **Level**       | Difficulty, for example _General Interest_                                        |
| **Topics**      | Topic tags set in Studio                                                          |
| **Tags**        | Free-form tags                                                                    |
| **Subject**     | Subject area                                                                      |
| **Format**      | Delivery format                                                                   |
| **Price**       | Free or paid                                                                      |
| **Certificate** | Whether the content awards a certificate                                          |

Each facet has its own **Filter** box for finding options in long lists. Filters combine: the results must match every facet you select.

## Searching

Type a keyword in the header **Search** box and press **Enter**. The query appears as a `Q:` chip next to any other filters. Remove the chip to clear the search.

![Search results for "linux"](images/03-discover/search-results.jpg)

## Recommended content

Tick **Access › Recommended** to see only what has been recommended to you. Recommendations come from the organization's recommendation engine. Admins can tune it under [Advanced › Recommendation System Prompts](12-organization-admin.md#advanced).

![Recommended filter applied](images/03-discover/recommended.jpg)

## Shortcuts: Courses, Programs and Pathways

The sidebar shortcuts open Discover pre-filtered to your enrolled content of one type.

| Sidebar item | Applied filters     | URL                                        |
| ------------ | ------------------- | ------------------------------------------ |
| **Courses**  | Courses · Enrolled  | `/discover?content=courses&enrolled=true`  |
| **Programs** | Programs · Enrolled | `/discover?content=programs&enrolled=true` |
| **Pathways** | Pathways · Enrolled | `/discover?content=pathways&enrolled=true` |

![My courses: the Courses shortcut](images/03-discover/my-courses.jpg)

![My programs: the Programs shortcut](images/03-discover/my-programs.jpg)

If you are not enrolled in anything of that type, the page shows **No enrolled content found**:

![No enrolled pathways](images/03-discover/my-pathways-empty.jpg)

Remove the **Enrolled** chip to browse everything of that type in the catalog.

## Who sees the Discover page

Admins can turn the Discover page on or off for their organization with [Advanced › Discover page](12-organization-admin.md#advanced).
