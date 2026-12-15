-- TEST CONTENT: 7 devotionals, 3 Sunday Scriptural Study outlines, 2 ebooks.
-- Run in Supabase > SQL Editor (it runs with admin rights, so no app login is needed).
-- Before running, upload the two PDFs in this folder to Storage > ebooks (bucket root, keep the file names).
-- Existing entries on the same dates are NOT overwritten.
-- To remove everything this file adds, run supabase/seed/remove_test_content.sql.

-- ========== DEVOTIONALS (13–19 Dec 2026) ==========
insert into public.devotionals (id, date, title, scripture_ref, scripture_text, body, prayer, confession) values
('00000000-0000-4000-8000-000000000101', '2026-12-13', 'The Light Has Come', 'John 1:5',
 'And the light shineth in darkness; and the darkness comprehended it not.',
 'In this season we remember that Jesus came as light into a dark world. Darkness has no power to put out that light. Whatever darkness you are facing (confusion, fear, loss) the light of Christ is stronger. Light does not argue with darkness; it simply shines, and darkness gives way. Let His light shine in the areas of your life you have kept hidden, and let it shine through you to those around you.',
 'Lord Jesus, shine Your light into every dark place in my life. Let me carry Your light to my family and community. Amen.',
 'I am a child of light. Darkness has no hold on me. The light of Christ shines through me today.'),
('00000000-0000-4000-8000-000000000102', '2026-12-14', 'Peace in the Storm', 'Mark 4:39',
 'And he arose, and rebuked the wind, and said unto the sea, Peace, be still. And the wind ceased, and there was a great calm.',
 'The disciples were afraid because they looked at the waves; Jesus was at peace because He knew the Father. The same Jesus who spoke to the storm lives in you. Storms will come, but they do not have the final word. Speak peace over your situation today, not because the storm has stopped, but because the One who controls it is with you in the boat.',
 'Father, I give You every storm I am facing. Fill my heart with the peace that passes understanding. Amen.',
 'Jesus is in my boat. I will not sink. I have peace that the world cannot give or take away.'),
('00000000-0000-4000-8000-000000000103', '2026-12-15', 'His Mercies Are New', 'Lamentations 3:22-23',
 'It is of the LORD''s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.',
 'Yesterday''s failures do not cancel today''s mercy. God does not ration His compassion or hand it out based on your performance. Every morning is a fresh start. Receive His forgiveness for what went wrong, receive His strength for what is ahead, and walk into today with confidence. His faithfulness is greater than your weakness.',
 'Thank You, Lord, for new mercies this morning. I receive Your forgiveness and Your strength for today. Amen.',
 'God''s mercies over my life are new today. His faithfulness surrounds me. I am not consumed.'),
('00000000-0000-4000-8000-000000000104', '2026-12-16', 'Ask, Seek, Knock', 'Matthew 7:7',
 'Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you.',
 'Jesus invites persistence. Asking is bringing your need; seeking is pursuing God''s will; knocking is refusing to give up at a closed door. God is not annoyed by your prayers; He delights in them. If an answer has delayed, keep asking, keep seeking, keep knocking. The promise is sure: it shall be given, you shall find, it shall be opened.',
 'Father, I bring my requests to You again today with faith. Open the doors that only You can open. Amen.',
 'I ask and I receive. I seek and I find. Doors of favour are opening for me.'),
('00000000-0000-4000-8000-000000000105', '2026-12-17', 'Strength for the Weary', 'Isaiah 40:29',
 'He giveth power to the faint; and to them that have no might he increaseth strength.',
 'God''s strength is not for the strong; it is for the faint. If you feel tired today, physically, emotionally or spiritually, you qualify for His power. Wait on Him in worship and in the Word. As you wait, He exchanges your weakness for His strength, and you will run and not be weary.',
 'Lord, I am weary, but You are strong. Renew my strength today as I wait upon You. Amen.',
 'The strength of God is my portion. I mount up with wings as eagles. I run and I am not weary.'),
('00000000-0000-4000-8000-000000000106', '2026-12-18', 'A Grateful Heart', '1 Thessalonians 5:18',
 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.',
 'Thanksgiving is not denial of problems; it is choosing to see God in the middle of them. Gratitude shifts our focus from what we lack to what we have, and from the size of the problem to the goodness of God. Take a moment today to list ten things you are thankful for, and thank God for each one by name.',
 'Thank You, Father, for Your goodness in every season. Give me a heart that sees Your hand in all things. Amen.',
 'I am grateful. I will bless the Lord at all times; His praise shall continually be in my mouth.'),
('00000000-0000-4000-8000-000000000107', '2026-12-19', 'Unto Us a Child Is Born', 'Isaiah 9:6',
 'For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.',
 'Every name of Jesus is a promise. Need direction? He is Counsellor. Facing the impossible? He is the Mighty God. Feeling alone? He is the Everlasting Father. Troubled? He is the Prince of Peace. As Christmas draws near, let these names become personal to you. The government of your life rests on His shoulders, not yours.',
 'Jesus, You are my Wonderful Counsellor and Prince of Peace. I place the government of my life on Your shoulders. Amen.',
 'Jesus is Lord over my life. He counsels me, He fights for me, He fathers me and He gives me peace.')
on conflict (date) do nothing;

-- ========== SUNDAY SCRIPTURAL STUDY (6, 13, 20 Dec 2026) ==========
insert into public.study_outlines (id, study_date, topic, memory_verse, bible_reading, introduction, points, questions, conclusion) values
('00000000-0000-4000-8000-000000000201', '2026-12-06', 'The Fruit of the Spirit',
 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, meekness, temperance: against such there is no law. (Galatians 5:22-23)',
 'Galatians 5:16-26',
 'Gifts are given, but fruit is grown. The fruit of the Spirit is the character of Christ formed in the believer as we walk with the Holy Spirit.',
 '[{"heading":"Fruit Comes from Abiding","content":"Branches do not strain to produce fruit; they stay connected to the vine. Our first task is to remain in Christ through prayer, the Word and obedience.","scriptures":"John 15:4-5"},
   {"heading":"Fruit Is Seen in Relationships","content":"Love, patience and gentleness are tested in how we treat people, especially difficult people. Our homes and workplaces are the orchard where fruit is displayed.","scriptures":"1 Corinthians 13:4-7"},
   {"heading":"Fruit Takes Time","content":"Fruit grows through seasons. God uses trials to develop patience and maturity in us. Do not despise the process.","scriptures":"James 1:2-4"}]'::jsonb,
 '["Which fruit of the Spirit do you find easiest, and which hardest?","How does abiding in Christ practically look in your daily routine?","Share an experience where a trial produced fruit in your life."]'::jsonb,
 'Let us yield to the Holy Spirit daily so that the character of Christ is seen in us and brings glory to God.'),
('00000000-0000-4000-8000-000000000202', '2026-12-13', 'The Purpose of His Coming',
 'For the Son of man is come to seek and to save that which was lost. (Luke 19:10)',
 'Luke 2:8-20; 1 John 3:8',
 'Christmas is more than a celebration; it is God''s answer to humanity''s greatest need. Jesus came with a clear purpose.',
 '[{"heading":"He Came to Save","content":"The angel announced a Saviour. Jesus came to rescue us from sin and its consequences, and to reconcile us to the Father.","scriptures":"Matthew 1:21; Luke 2:11"},
   {"heading":"He Came to Destroy the Works of the Devil","content":"Sickness, oppression and bondage are works of the enemy that Jesus came to undo. We walk in the victory He secured.","scriptures":"1 John 3:8; Acts 10:38"},
   {"heading":"He Came to Give Abundant Life","content":"Jesus did not come only to get us into heaven, but to bring heaven''s life into us now: joy, peace, purpose.","scriptures":"John 10:10"},
   {"heading":"He Came to Reveal the Father","content":"Jesus shows us what God is like: compassionate, holy and full of grace and truth.","scriptures":"John 1:14,18; John 14:9"}]'::jsonb,
 '["Which purpose of Christ''s coming speaks most to you this season, and why?","How can we share the true meaning of Christmas with our neighbours?","What works of the enemy do you need to see destroyed in your life?"]'::jsonb,
 'As we celebrate, let us receive all that Jesus came to give and share this good news with others.'),
('00000000-0000-4000-8000-000000000203', '2026-12-20', 'Walking in Obedience Like Mary',
 'And Mary said, Behold the handmaid of the Lord; be it unto me according to thy word. (Luke 1:38)',
 'Luke 1:26-38',
 'Mary''s response to the angel is a model of surrender. She did not understand everything, but she said yes to God.',
 '[{"heading":"Obedience Begins with Hearing","content":"Mary received a word from God. We must position ourselves to hear through prayer and Scripture.","scriptures":"Luke 1:28-31; Romans 10:17"},
   {"heading":"Obedience Asks Honest Questions","content":"Mary asked how, not whether. It is not wrong to seek understanding, as long as our hearts are willing.","scriptures":"Luke 1:34"},
   {"heading":"Obedience Surrenders Reputation","content":"Saying yes cost Mary misunderstanding and risk. True obedience values God''s approval above people''s opinions.","scriptures":"Galatians 1:10"},
   {"heading":"Obedience Releases the Miraculous","content":"Because Mary believed and obeyed, the Word became flesh in her. Our obedience opens the door for God''s promises to manifest.","scriptures":"Luke 1:45"}]'::jsonb,
 '["What is God asking you to say yes to in this season?","What fears make obedience difficult, and how can we overcome them?","How can we support one another to obey God?"]'::jsonb,
 'Like Mary, let us say "be it unto me according to thy word" and trust God with the outcome.')
on conflict (study_date) do nothing;

-- ========== EBOOKS ==========
-- file_path must match the file names uploaded to Storage > ebooks.
insert into public.ebooks (id, title, author, description, price_kobo, file_path) values
('00000000-0000-4000-8000-000000000301', 'Walking in Faith', 'Revealed Word of God Global Ministry',
 'Seven days of trusting God: short daily meditations on hearing, speaking, waiting and resting in faith. (Test book, free.)',
 0, 'test-walking-in-faith.pdf'),
('00000000-0000-4000-8000-000000000302', 'The Power of Prayer', 'Revealed Word of God Global Ministry',
 'A practical guide to praying the Word, praying in faith, persistence and intercession, with a simple daily prayer pattern. (Test book, ₦500, use it to test the transfer and approval flow.)',
 50000, 'test-power-of-prayer.pdf')
on conflict (id) do nothing;
