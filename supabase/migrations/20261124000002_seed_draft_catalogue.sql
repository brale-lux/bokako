-- Seed. No prices or files: complete in /admin.
-- The six products already on the site are 'coming_soon' with their existing slugs and copy,
-- so no page or URL disappears when the database takes over. New products are hidden drafts.
insert into categories (id,label,tagline,sort_order) values
 ('home-energy','Home & Energy','Solar, heat pump & renovation calculators',1),
 ('sport-analytics','Sport & Analytics','Data, stats & performance tracking',2),
 ('health-tracking','Health & Tracking','Monitor, track & analyse your progress',3),
 ('finance-planning','Finance & Planning','Plan ahead with clear numbers',4)
on conflict do nothing;

insert into products (slug,title,short_description,description,category_id,status,features,featured,sort_order) values
 ('solar-quote-analyzer','Solar Quote Analyzer','Compare solar installation quotes side by side.',
  'An Excel workbook for comparing solar panel quotes. Enter the details from each quote and see costs, expected yield and payback laid out clearly.',
  'home-energy','coming_soon','["Side-by-side quote comparison","Cost and payback overview","Editable assumptions"]',true,1),
 ('heat-pump-quote-analyzer','Heat Pump Quote Analyzer','Weigh heat pump offers against your current heating costs.',
  'An Excel workbook for evaluating heat pump quotes against your current heating costs.',
  'home-energy','coming_soon','["Quote comparison","Running-cost estimate","Editable assumptions"]',true,2),
 ('renovation-quote-analyzer','Renovation Quote Analyzer','Line up renovation quotes and see where the money goes.',
  'An Excel workbook for breaking down and comparing renovation quotes.',
  'home-energy','coming_soon','["Itemised quote comparison","Budget tracking","Editable assumptions"]',false,3),
 ('betting-tracker','Betting Tracker','Log your bets and analyse your results over time.',
  'An Excel workbook for recording bets and reviewing performance with simple statistics.',
  'sport-analytics','coming_soon','["Bet log","Performance statistics","Charts"]',true,4),
 ('financial-independence-planner','Financial Independence Planner','Model your savings and see how close you are to your goal.',
  'An Excel workbook for projecting savings, spending and progress towards financial independence. This is a planning tool, not financial advice.',
  'finance-planning','coming_soon','["Savings projection","Scenario inputs","Progress overview"]',false,5),
 ('health-tracking-template','Health Tracking Template','Track habits and measurements and spot trends.',
  'A template for tracking health measurements and habits over time.',
  'health-tracking','coming_soon','["Daily tracking","Trend charts"]',false,6)
on conflict (slug) do nothing;

insert into products (slug,title,short_description,category_id,product_type,status,sort_order) values
 ('rental-property-investment-analyzer','Rental Property Investment Analyzer','Evaluate rental property investments.','finance-planning','excel_download','draft',7),
 ('simple-budget-planner','Simple Budget Planner','Plan and track a monthly budget.','finance-planning','excel_download','draft',8),
 ('betting-tracker-basic','Betting Tracker Basic','Log your bets and analyse results.','sport-analytics','excel_download','draft',9),
 ('betting-tracker-pro','Betting Tracker Pro','Advanced betting statistics.','sport-analytics','excel_download','draft',10),
 ('betting-tracker-online-basic','Betting Tracker Online Basic','Web-based betting tracker (subscription).','sport-analytics','subscription','draft',11),
 ('betting-tracker-online-pro','Betting Tracker Online Pro','Web-based betting tracker, Pro tier (subscription).','sport-analytics','subscription','draft',12)
on conflict (slug) do nothing;

-- Keep the existing Solar cover image.
insert into product_assets (product_id,kind,url,alt)
select id,'cover','/products/solar-quote-analyzer-card.webp','Solar Quote Analyzer'
from products p
where p.slug = 'solar-quote-analyzer'
  and not exists (select 1 from product_assets a where a.product_id = p.id and a.kind = 'cover');
