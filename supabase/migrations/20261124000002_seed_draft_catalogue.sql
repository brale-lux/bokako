-- Draft seed. Nothing is published, no prices, no files: complete in /admin.
-- Solar and Heat Pump keep their existing "coming soon" public status so the live site is unchanged.
insert into categories (id,label,tagline,sort_order) values
 ('home-energy','Home & Energy','Solar, heat pump & renovation calculators',1),
 ('sport-analytics','Sport & Analytics','Data, stats & performance tracking',2),
 ('health-tracking','Health & Tracking','Monitor, track & analyse your progress',3),
 ('finance-planning','Finance & Planning','Plan ahead with clear numbers',4)
on conflict do nothing;

insert into products (slug,title,short_description,category_id,product_type,status,sort_order) values
 ('solar-quote-analyzer','Solar Quote Analyzer','Compare solar installation quotes side by side.','home-energy','excel_download','coming_soon',1),
 ('heat-pump-quote-analyzer','Heat Pump Quote Analyzer','Weigh heat pump offers against your current heating costs.','home-energy','excel_download','coming_soon',2),
 ('rental-property-investment-analyzer','Rental Property Investment Analyzer','Evaluate rental property investments.','finance-planning','excel_download','draft',3),
 ('simple-budget-planner','Simple Budget Planner','Plan and track a monthly budget.','finance-planning','excel_download','draft',4),
 ('betting-tracker-basic','Betting Tracker Basic','Log your bets and analyse results.','sport-analytics','excel_download','draft',5),
 ('betting-tracker-pro','Betting Tracker Pro','Advanced betting statistics.','sport-analytics','excel_download','draft',6),
 ('betting-tracker-online-basic','Betting Tracker Online Basic','Web-based betting tracker (subscription).','sport-analytics','subscription','draft',7),
 ('betting-tracker-online-pro','Betting Tracker Online Pro','Web-based betting tracker, Pro tier (subscription).','sport-analytics','subscription','draft',8),
 ('financial-independence-planner','Financial Independence Planner','Model savings and progress towards your goal.','finance-planning','excel_download','draft',9)
on conflict (slug) do nothing;
