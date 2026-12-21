# Task 3 · Phase 4 · Public và SEO

PublicService điều phối hồ sơ, hub, page và post. PortfolioDiscovery giữ hai pipeline. SitemapService nhận dữ liệu từ AccountsService, PublishedPortfolios, PublishedPages và PublishedPosts. MetadataService dùng lại luồng đọc hiện tại.

## Đối chiếu

Controller giữ route, XML và robots. Dùng chung publicFrontendUrl và normalizeSlug. Giữ cả hành vi tăng view khi đọc metadata bài viết và cách Explore đếm bài hiện tại để xử lý riêng TD-08 và TD-03.

## Bàn giao

Đối chiếu kiểm tra tích hợp ở task-11. Tiếp theo tách client PostType và Post.
