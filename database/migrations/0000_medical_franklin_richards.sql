CREATE TABLE `account` (
	`id` varchar(36) NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` timestamp(3),
	`refresh_token_expires_at` timestamp(3),
	`scope` text,
	`password` text,
	`created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` timestamp(3) NOT NULL,
	CONSTRAINT `account_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` varchar(36) NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`token` varchar(255) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` timestamp(3) NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` varchar(36) NOT NULL,
	CONSTRAINT `session_id` PRIMARY KEY(`id`),
	CONSTRAINT `session_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` text,
	`created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `user_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` varchar(36) NOT NULL,
	`identifier` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`expires_at` timestamp(3) NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `announcements` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`badge` varchar(16) NOT NULL DEFAULT 'New',
	`title` varchar(150) NOT NULL,
	`body` varchar(500),
	`url` varchar(512),
	`package_id` int unsigned,
	`package_version_id` bigint unsigned,
	`starts_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`ends_at` datetime(3),
	`include_in_digest` boolean NOT NULL DEFAULT true,
	`created_by` varchar(36),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `announcements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36),
	`session_id` varchar(36),
	`event` varchar(64) NOT NULL,
	`ip_address` varbinary(16),
	`user_agent` varchar(512),
	`metadata` json,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bookmarks` (
	`user_id` varchar(36) NOT NULL,
	`page_id` bigint unsigned NOT NULL,
	`note` varchar(280),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `bookmarks_user_id_page_id_pk` PRIMARY KEY(`user_id`,`page_id`)
);
--> statement-breakpoint
CREATE TABLE `doc_headings` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`page_id` bigint unsigned NOT NULL,
	`parent_id` bigint unsigned,
	`anchor` varchar(150) NOT NULL,
	`text` varchar(255) NOT NULL,
	`level` smallint unsigned NOT NULL,
	`sort_order` smallint NOT NULL DEFAULT 0,
	CONSTRAINT `doc_headings_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_doc_headings` UNIQUE(`page_id`,`anchor`)
);
--> statement-breakpoint
CREATE TABLE `doc_page_relations` (
	`page_id` bigint unsigned NOT NULL,
	`related_page_id` bigint unsigned NOT NULL,
	`sort_order` smallint NOT NULL DEFAULT 0,
	CONSTRAINT `doc_page_relations_page_id_related_page_id_pk` PRIMARY KEY(`page_id`,`related_page_id`)
);
--> statement-breakpoint
CREATE TABLE `doc_page_stats` (
	`page_id` bigint unsigned NOT NULL,
	`views_total` bigint unsigned NOT NULL DEFAULT 0,
	`views_7d` int unsigned NOT NULL DEFAULT 0,
	`views_30d` int unsigned NOT NULL DEFAULT 0,
	`bookmarks_count` int unsigned NOT NULL DEFAULT 0,
	`helpful_yes` int unsigned NOT NULL DEFAULT 0,
	`helpful_no` int unsigned NOT NULL DEFAULT 0,
	`last_viewed_at` datetime(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `doc_page_stats_page_id` PRIMARY KEY(`page_id`)
);
--> statement-breakpoint
CREATE TABLE `doc_pages` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`doc_version_id` int unsigned NOT NULL,
	`section_id` int unsigned,
	`parent_id` bigint unsigned,
	`package_id` int unsigned,
	`element_id` bigint unsigned,
	`kind` enum('guide','package','element','reference','changelog','page') NOT NULL DEFAULT 'guide',
	`slug` varchar(100) NOT NULL,
	`path` varchar(255) NOT NULL,
	`title` varchar(150) NOT NULL,
	`description` varchar(500),
	`icon_name` varchar(64),
	`mdx_source_path` varchar(255),
	`content_hash` binary(32),
	`edit_url` varchar(2048),
	`source_url` varchar(2048),
	`sort_order` smallint NOT NULL DEFAULT 0,
	`is_published` boolean NOT NULL DEFAULT true,
	`published_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `doc_pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_doc_pages_path` UNIQUE(`doc_version_id`,`path`)
);
--> statement-breakpoint
CREATE TABLE `doc_sections` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`doc_version_id` int unsigned NOT NULL,
	`slug` varchar(64) NOT NULL,
	`title` varchar(100) NOT NULL,
	`requires_auth` boolean NOT NULL DEFAULT false,
	`sort_order` smallint NOT NULL DEFAULT 0,
	CONSTRAINT `doc_sections_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_doc_sections` UNIQUE(`doc_version_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `doc_versions` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`label` varchar(16) NOT NULL,
	`slug` varchar(16) NOT NULL,
	`status` enum('next','current','legacy','archived') NOT NULL DEFAULT 'current',
	`is_default` boolean NOT NULL DEFAULT false,
	`released_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `doc_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_doc_versions_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `element_examples` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`element_id` bigint unsigned NOT NULL,
	`slug` varchar(100) NOT NULL,
	`title` varchar(150) NOT NULL,
	`filename` varchar(150),
	`language` varchar(32) NOT NULL DEFAULT 'tsx',
	`code` text NOT NULL,
	`preview_key` varchar(150),
	`sort_order` smallint NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `element_examples_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_element_examples` UNIQUE(`element_id`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `element_props` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`element_id` bigint unsigned NOT NULL,
	`name` varchar(100) NOT NULL,
	`type_signature` varchar(1024) NOT NULL,
	`default_value` varchar(255),
	`is_required` boolean NOT NULL DEFAULT false,
	`description` varchar(1000),
	`deprecated` boolean NOT NULL DEFAULT false,
	`sort_order` smallint NOT NULL DEFAULT 0,
	CONSTRAINT `element_props_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_element_props` UNIQUE(`element_id`,`name`)
);
--> statement-breakpoint
CREATE TABLE `elements` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`package_id` int unsigned NOT NULL,
	`slug` varchar(100) NOT NULL,
	`name` varchar(100) NOT NULL,
	`export_name` varchar(100) NOT NULL,
	`kind` enum('component','layout','hook','helper','provider','icon','icon_set','animation','font','theme_token','type') NOT NULL,
	`rendering` enum('client','server','universal') NOT NULL DEFAULT 'universal',
	`import_path` varchar(255) NOT NULL,
	`source_path` varchar(255),
	`summary` varchar(500),
	`status` enum('pending','beta','stable','deprecated') NOT NULL DEFAULT 'stable',
	`since_version` varchar(32),
	`sort_order` smallint NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `elements_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_elements_export` UNIQUE(`package_id`,`export_name`,`rendering`)
);
--> statement-breakpoint
CREATE TABLE `email_deliveries` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36),
	`to_email` varchar(320) NOT NULL,
	`template` enum('magic_sign_in','magic_sign_up','email_verification','password_reset','email_change','password_changed','new_sign_in','whats_new_digest','account_deleted') NOT NULL,
	`verification_id` varchar(36),
	`provider` varchar(32),
	`provider_message_id` varchar(191),
	`status` enum('queued','sent','delivered','bounced','complained','failed') NOT NULL DEFAULT 'queued',
	`error` varchar(500),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`sent_at` datetime(3),
	CONSTRAINT `email_deliveries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `email_preferences` (
	`user_id` varchar(36) NOT NULL,
	`whats_new_digest` boolean NOT NULL DEFAULT true,
	`digest_frequency` enum('weekly','monthly') NOT NULL DEFAULT 'monthly',
	`product_announcements` boolean NOT NULL DEFAULT false,
	`security_alerts` boolean NOT NULL DEFAULT true,
	`unsubscribe_token_hash` binary(32),
	`unsubscribed_all_at` datetime(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `email_preferences_user_id` PRIMARY KEY(`user_id`),
	CONSTRAINT `uq_email_prefs_unsub` UNIQUE(`unsubscribe_token_hash`)
);
--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36),
	`page_id` bigint unsigned,
	`kind` enum('broken_link','issue','helpful','not_helpful','suggestion') NOT NULL,
	`path` varchar(512) NOT NULL,
	`message` text,
	`contact_email` varchar(320),
	`github_issue_url` varchar(512),
	`status` enum('new','triaged','resolved','spam') NOT NULL DEFAULT 'new',
	`user_agent` varchar(512),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locales` (
	`code` varchar(16) NOT NULL,
	`english_name` varchar(64) NOT NULL,
	`native_name` varchar(64) NOT NULL,
	`is_rtl` boolean NOT NULL DEFAULT false,
	`is_enabled` boolean NOT NULL DEFAULT true,
	`sort_order` smallint NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `locales_code` PRIMARY KEY(`code`)
);
--> statement-breakpoint
CREATE TABLE `package_versions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`package_id` int unsigned NOT NULL,
	`version` varchar(32) NOT NULL,
	`release_line` varchar(16) NOT NULL,
	`channel` enum('latest','beta','next','canary') NOT NULL DEFAULT 'latest',
	`is_latest` boolean NOT NULL DEFAULT false,
	`git_tag` varchar(64),
	`changelog_md` text,
	`next_peer_range` varchar(64),
	`react_peer_range` varchar(64),
	`deprecated_message` varchar(255),
	`released_at` datetime(3) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `package_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_package_versions` UNIQUE(`package_id`,`version`)
);
--> statement-breakpoint
CREATE TABLE `packages` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`slug` varchar(64) NOT NULL,
	`npm_name` varchar(214) NOT NULL,
	`display_name` varchar(64) NOT NULL,
	`framework` enum('nextjs','react','vue','lit','flutter') NOT NULL DEFAULT 'nextjs',
	`tagline` varchar(160),
	`description` text,
	`icon_name` varchar(64),
	`github_repo` varchar(140),
	`default_branch` varchar(64) NOT NULL DEFAULT 'main',
	`status` enum('planned','pending','beta','stable','deprecated') NOT NULL DEFAULT 'pending',
	`latest_version` varchar(32),
	`sort_order` smallint NOT NULL DEFAULT 0,
	`is_published` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `packages_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_packages_slug` UNIQUE(`framework`,`slug`),
	CONSTRAINT `uq_packages_npm_name` UNIQUE(`npm_name`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`user_id` varchar(36) NOT NULL,
	`display_name` varchar(100) NOT NULL,
	`initials` varchar(4),
	`avatar_url` varchar(2048),
	`avatar_source` enum('initials','github','upload') NOT NULL DEFAULT 'initials',
	`bio` varchar(280),
	`website_url` varchar(2048),
	`location` varchar(100),
	`timezone` varchar(64),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `profiles_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `recently_viewed` (
	`user_id` varchar(36) NOT NULL,
	`page_id` bigint unsigned NOT NULL,
	`view_count` int unsigned NOT NULL DEFAULT 1,
	`first_viewed_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`last_viewed_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `recently_viewed_user_id_page_id_pk` PRIMARY KEY(`user_id`,`page_id`)
);
--> statement-breakpoint
CREATE TABLE `redirects` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`from_path` varchar(255) NOT NULL,
	`to_path` varchar(255) NOT NULL,
	`status_code` smallint unsigned NOT NULL DEFAULT 308,
	`is_suggestion` boolean NOT NULL DEFAULT false,
	`hits` int unsigned NOT NULL DEFAULT 0,
	`last_hit_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `redirects_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_redirects_from` UNIQUE(`from_path`)
);
--> statement-breakpoint
CREATE TABLE `search_documents` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`doc_version_id` int unsigned NOT NULL,
	`entity_type` enum('package','element','prop','page','heading','guide') NOT NULL,
	`entity_id` bigint unsigned NOT NULL,
	`page_id` bigint unsigned,
	`title` varchar(255) NOT NULL,
	`breadcrumb` varchar(255),
	`url` varchar(512) NOT NULL,
	`keywords` varchar(1024),
	`excerpt` text,
	`weight` smallint NOT NULL DEFAULT 0,
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `search_documents_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_search_documents_entity` UNIQUE(`doc_version_id`,`entity_type`,`entity_id`)
);
--> statement-breakpoint
CREATE TABLE `search_queries` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36),
	`anon_id` char(26),
	`query` varchar(255) NOT NULL,
	`scope` enum('all','components','props','guides','packages') NOT NULL DEFAULT 'all',
	`source` enum('cmdk','searchbar','not_found') NOT NULL DEFAULT 'cmdk',
	`results_count` smallint unsigned NOT NULL DEFAULT 0,
	`selected_url` varchar(512),
	`selected_doc_id` bigint unsigned,
	`cleared_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `search_queries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_settings` (
	`user_id` varchar(36) NOT NULL,
	`theme` enum('system','light','dark') NOT NULL DEFAULT 'system',
	`accent_color` varchar(32) NOT NULL DEFAULT 'primary',
	`density` enum('compact','comfortable') NOT NULL DEFAULT 'comfortable',
	`font_size_px` smallint unsigned NOT NULL DEFAULT 16,
	`reduced_motion` boolean,
	`always_show_focus_rings` boolean NOT NULL DEFAULT false,
	`package_manager` enum('pnpm','npm','yarn','bun') NOT NULL DEFAULT 'pnpm',
	`locale_code` varchar(16) NOT NULL DEFAULT 'en',
	`docs_version_id` int unsigned,
	`sidebar_collapsed` boolean NOT NULL DEFAULT false,
	`settings_version` int unsigned NOT NULL DEFAULT 1,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `user_settings_user_id` PRIMARY KEY(`user_id`),
	CONSTRAINT `ck_user_settings_font_size` CHECK(`user_settings`.`font_size_px` IN (14, 15, 16, 18))
);
--> statement-breakpoint
ALTER TABLE `account` ADD CONSTRAINT `account_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `session` ADD CONSTRAINT `session_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `announcements` ADD CONSTRAINT `fk_announcements_package` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `announcements` ADD CONSTRAINT `fk_announcements_version` FOREIGN KEY (`package_version_id`) REFERENCES `package_versions`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `announcements` ADD CONSTRAINT `fk_announcements_author` FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD CONSTRAINT `fk_audit_logs_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD CONSTRAINT `fk_audit_logs_session` FOREIGN KEY (`session_id`) REFERENCES `session`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookmarks` ADD CONSTRAINT `fk_bookmarks_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `bookmarks` ADD CONSTRAINT `fk_bookmarks_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_headings` ADD CONSTRAINT `fk_doc_headings_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_headings` ADD CONSTRAINT `fk_doc_headings_parent` FOREIGN KEY (`parent_id`) REFERENCES `doc_headings`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_page_relations` ADD CONSTRAINT `fk_doc_rel_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_page_relations` ADD CONSTRAINT `fk_doc_rel_related` FOREIGN KEY (`related_page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_page_stats` ADD CONSTRAINT `fk_doc_page_stats_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_pages` ADD CONSTRAINT `fk_doc_pages_version` FOREIGN KEY (`doc_version_id`) REFERENCES `doc_versions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_pages` ADD CONSTRAINT `fk_doc_pages_section` FOREIGN KEY (`section_id`) REFERENCES `doc_sections`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_pages` ADD CONSTRAINT `fk_doc_pages_parent` FOREIGN KEY (`parent_id`) REFERENCES `doc_pages`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_pages` ADD CONSTRAINT `fk_doc_pages_package` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_pages` ADD CONSTRAINT `fk_doc_pages_element` FOREIGN KEY (`element_id`) REFERENCES `elements`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `doc_sections` ADD CONSTRAINT `fk_doc_sections_version` FOREIGN KEY (`doc_version_id`) REFERENCES `doc_versions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `element_examples` ADD CONSTRAINT `fk_element_examples_element` FOREIGN KEY (`element_id`) REFERENCES `elements`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `element_props` ADD CONSTRAINT `fk_element_props_element` FOREIGN KEY (`element_id`) REFERENCES `elements`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `elements` ADD CONSTRAINT `fk_elements_package` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `email_deliveries` ADD CONSTRAINT `fk_email_deliveries_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `email_deliveries` ADD CONSTRAINT `fk_email_deliveries_verification` FOREIGN KEY (`verification_id`) REFERENCES `verification`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `email_preferences` ADD CONSTRAINT `email_preferences_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feedback` ADD CONSTRAINT `fk_feedback_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `feedback` ADD CONSTRAINT `fk_feedback_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `package_versions` ADD CONSTRAINT `fk_package_versions_package` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profiles` ADD CONSTRAINT `profiles_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recently_viewed` ADD CONSTRAINT `fk_recently_viewed_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `recently_viewed` ADD CONSTRAINT `fk_recently_viewed_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `search_documents` ADD CONSTRAINT `fk_search_documents_version` FOREIGN KEY (`doc_version_id`) REFERENCES `doc_versions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `search_documents` ADD CONSTRAINT `fk_search_documents_page` FOREIGN KEY (`page_id`) REFERENCES `doc_pages`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `search_queries` ADD CONSTRAINT `fk_search_queries_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `search_queries` ADD CONSTRAINT `fk_search_queries_doc` FOREIGN KEY (`selected_doc_id`) REFERENCES `search_documents`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_settings` ADD CONSTRAINT `user_settings_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_settings` ADD CONSTRAINT `fk_user_settings_locale` FOREIGN KEY (`locale_code`) REFERENCES `locales`(`code`) ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `user_settings` ADD CONSTRAINT `fk_user_settings_docs_version` FOREIGN KEY (`docs_version_id`) REFERENCES `doc_versions`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE INDEX `ix_announcements_active` ON `announcements` (`starts_at`,`ends_at`);--> statement-breakpoint
CREATE INDEX `ix_announcements_package` ON `announcements` (`package_id`);--> statement-breakpoint
CREATE INDEX `ix_announcements_version` ON `announcements` (`package_version_id`);--> statement-breakpoint
CREATE INDEX `ix_announcements_created_by` ON `announcements` (`created_by`);--> statement-breakpoint
CREATE INDEX `ix_audit_logs_user` ON `audit_logs` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_audit_logs_session` ON `audit_logs` (`session_id`);--> statement-breakpoint
CREATE INDEX `ix_audit_logs_event` ON `audit_logs` (`event`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_bookmarks_user_created` ON `bookmarks` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_bookmarks_page` ON `bookmarks` (`page_id`);--> statement-breakpoint
CREATE INDEX `ix_doc_headings_parent` ON `doc_headings` (`parent_id`);--> statement-breakpoint
CREATE INDEX `ix_doc_page_relations_related` ON `doc_page_relations` (`related_page_id`);--> statement-breakpoint
CREATE INDEX `ix_doc_page_stats_popular` ON `doc_page_stats` (`views_7d`);--> statement-breakpoint
CREATE INDEX `ix_doc_pages_section` ON `doc_pages` (`section_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `ix_doc_pages_parent` ON `doc_pages` (`parent_id`);--> statement-breakpoint
CREATE INDEX `ix_doc_pages_package` ON `doc_pages` (`package_id`);--> statement-breakpoint
CREATE INDEX `ix_doc_pages_element` ON `doc_pages` (`element_id`);--> statement-breakpoint
CREATE INDEX `ix_elements_slug` ON `elements` (`package_id`,`slug`);--> statement-breakpoint
CREATE INDEX `ix_elements_kind` ON `elements` (`kind`);--> statement-breakpoint
CREATE INDEX `ix_email_deliveries_user` ON `email_deliveries` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_email_deliveries_verification` ON `email_deliveries` (`verification_id`);--> statement-breakpoint
CREATE INDEX `ix_email_deliveries_provider_msg` ON `email_deliveries` (`provider_message_id`);--> statement-breakpoint
CREATE INDEX `ix_feedback_status` ON `feedback` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_feedback_page` ON `feedback` (`page_id`);--> statement-breakpoint
CREATE INDEX `ix_feedback_user` ON `feedback` (`user_id`);--> statement-breakpoint
CREATE INDEX `ix_package_versions_latest` ON `package_versions` (`package_id`,`is_latest`);--> statement-breakpoint
CREATE INDEX `ix_package_versions_released` ON `package_versions` (`released_at`);--> statement-breakpoint
CREATE INDEX `ix_packages_sort` ON `packages` (`is_published`,`sort_order`);--> statement-breakpoint
CREATE INDEX `ix_recently_viewed_user_last` ON `recently_viewed` (`user_id`,`last_viewed_at`);--> statement-breakpoint
CREATE INDEX `ix_recently_viewed_page` ON `recently_viewed` (`page_id`);--> statement-breakpoint
CREATE INDEX `ix_search_documents_title` ON `search_documents` (`title`);--> statement-breakpoint
CREATE INDEX `ix_search_documents_page` ON `search_documents` (`page_id`);--> statement-breakpoint
CREATE INDEX `ix_search_queries_user` ON `search_queries` (`user_id`,`cleared_at`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_search_queries_anon` ON `search_queries` (`anon_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_search_queries_created` ON `search_queries` (`created_at`);--> statement-breakpoint
CREATE INDEX `ix_user_settings_locale` ON `user_settings` (`locale_code`);--> statement-breakpoint
CREATE INDEX `ix_user_settings_docs_version` ON `user_settings` (`docs_version_id`);