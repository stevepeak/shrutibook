-- Turn each song's free-text `artist` into a link to the band's artists:
-- add an artist for every name not already among them (matched ignoring
-- case and surrounding spaces), then link each song to its artist.
INSERT INTO `artist` (`id`, `band_id`, `name`, `created_at`)
SELECT
	lower(
		hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
		substr(hex(randomblob(2)), 2) || '-' ||
		substr('89ab', 1 + (abs(random()) % 4), 1) ||
		substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))
	),
	`band_id`,
	min(trim(`artist`)),
	cast(strftime('%s', 'now') AS integer) * 1000
FROM `song`
WHERE trim(coalesce(`artist`, '')) <> ''
	AND NOT EXISTS (
		SELECT 1 FROM `artist` a
		WHERE a.`band_id` = `song`.`band_id`
			AND lower(trim(a.`name`)) = lower(trim(`song`.`artist`))
	)
GROUP BY `band_id`, lower(trim(`artist`));
--> statement-breakpoint
INSERT OR IGNORE INTO `song_artist` (`song_id`, `artist_id`, `position`)
SELECT
	s.`id`,
	(
		SELECT a.`id` FROM `artist` a
		WHERE a.`band_id` = s.`band_id`
			AND lower(trim(a.`name`)) = lower(trim(s.`artist`))
		ORDER BY a.`created_at`
		LIMIT 1
	),
	0
FROM `song` s
WHERE trim(coalesce(s.`artist`, '')) <> '';
