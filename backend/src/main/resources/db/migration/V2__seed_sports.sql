-- Seed the six existing catalogue sports; leave existing descriptions unchanged.
INSERT INTO `sports` (`description`, `name`) VALUES
('Box cricket and outdoor cricket', 'Cricket'),
('Indoor badminton courts', 'Badminton'),
('Football turf bookings', 'Football'),
('Tennis court bookings', 'Tennis'),
('Indoor and outdoor basketball', 'Basketball'),
('Indoor table tennis facilities', 'Table Tennis')
ON DUPLICATE KEY UPDATE name = name;
