-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'English',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Products
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'kg',
  quantity TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  contact TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  is_sold BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX products_user_id_idx ON public.products(user_id);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view products" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users insert own products" ON public.products FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own products" ON public.products FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own products" ON public.products FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Schemes
CREATE TABLE public.schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  benefits TEXT NOT NULL DEFAULT '',
  eligibility_states TEXT[] NOT NULL DEFAULT '{}',
  eligible_occupations TEXT[] NOT NULL DEFAULT '{}',
  max_land_acres NUMERIC,
  eligible_categories TEXT[] NOT NULL DEFAULT '{}',
  eligibility_notes TEXT NOT NULL DEFAULT '',
  how_to_apply TEXT[] NOT NULL DEFAULT '{}',
  official_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.schemes TO anon, authenticated;
GRANT ALL ON public.schemes TO service_role;
ALTER TABLE public.schemes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view schemes" ON public.schemes FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.schemes (name, short_name, category, description, benefits, eligible_occupations, max_land_acres, eligible_categories, eligibility_notes, how_to_apply, official_url) VALUES
('Pradhan Mantri Kisan Samman Nidhi', 'PM-KISAN', 'Agriculture', 'Income support for all landholding farmer families.', 'Rs 6,000 per year in three instalments of Rs 2,000 directly to the bank account.', '{farmer}', NULL, '{}', 'Landholding farmer families. Income-tax payers, government employees and pensioners above Rs 10,000/month are excluded.', '{"Visit pmkisan.gov.in and click New Farmer Registration","Enter Aadhaar number, mobile and state","Fill land record details (khasra / survey number)","Submit and note the registration number","Complete e-KYC at a CSC or with OTP on the portal"}', 'https://pmkisan.gov.in'),
('Ayushman Bharat – Pradhan Mantri Jan Arogya Yojana', 'PM-JAY', 'Health', 'Cashless health insurance for poor and vulnerable families.', 'Free treatment up to Rs 5 lakh per family per year at empanelled hospitals.', '{}', NULL, '{}', 'Families listed in SECC 2011 data or holding a ration card in eligible categories. All senior citizens aged 70+ are eligible.', '{"Check eligibility at beneficiary.nha.gov.in or call 14555","Visit the nearest CSC or empanelled hospital with Aadhaar and ration card","Get identity verified and download the Ayushman card","Show the card at any empanelled hospital for cashless treatment"}', 'https://pmjay.gov.in'),
('Pradhan Mantri Awas Yojana – Gramin', 'PMAY-G', 'Housing', 'Financial help to build a pucca house for rural houseless families.', 'Rs 1.20 lakh in plain areas and Rs 1.30 lakh in hilly areas, plus 90-95 days of MGNREGA wages and Rs 12,000 for a toilet.', '{}', NULL, '{}', 'Houseless families or those living in kutcha houses, identified through SECC data and Gram Sabha verification.', '{"Check your name in the PMAY-G permanent wait list at the Gram Panchayat","Submit Aadhaar, bank passbook and job card to the Panchayat or Block office","Geo-tagging of the plot by officials","Money is released in instalments as construction progresses"}', 'https://pmayg.nic.in'),
('Pradhan Mantri Fasal Bima Yojana', 'PMFBY', 'Agriculture', 'Crop insurance against natural calamities, pests and diseases.', 'Low premium: 2% for kharif, 1.5% for rabi, 5% for commercial crops. Full sum insured paid on crop loss.', '{farmer}', NULL, '{}', 'All farmers including sharecroppers and tenant farmers growing notified crops in notified areas.', '{"Visit pmfby.gov.in or the nearest bank, CSC or insurance agent","Provide Aadhaar, bank details, land records and sowing certificate","Pay the farmer share of premium before the cut-off date","Report crop loss within 72 hours on the app or helpline 14447"}', 'https://pmfby.gov.in'),
('Kisan Credit Card', 'KCC', 'Agriculture', 'Short-term credit for crops, animal husbandry and fisheries at low interest.', 'Loan up to Rs 3 lakh at 7% interest, effectively 4% with prompt repayment. Collateral-free up to Rs 1.6 lakh.', '{farmer,dairy,fisher}', NULL, '{}', 'Farmers (owner, tenant, sharecropper), dairy farmers and fishers aged 18-75.', '{"Visit any bank branch or apply online on the bank or PM-KISAN portal","Submit identity, address and land proof with a passport photo","Bank verifies documents and sanctions the limit","Receive the KCC and use it for inputs and expenses"}', 'https://pmkisan.gov.in'),
('Soil Health Card Scheme', 'SHC', 'Agriculture', 'Free soil testing with crop-wise fertiliser recommendations.', 'Soil Health Card every 2 years showing nutrient status and dose recommendations to cut fertiliser cost.', '{farmer}', NULL, '{}', 'All farmers. Samples are collected by the agriculture department.', '{"Contact the village agriculture officer or Krishi Vigyan Kendra","Soil sample is collected from your field","Card is generated on soilhealth.dac.gov.in","Collect the card and follow the fertiliser advice"}', 'https://soilhealth.dac.gov.in'),
('National Agriculture Market', 'e-NAM', 'Market', 'Online trading platform connecting APMC mandis across India.', 'Sell produce to buyers anywhere in India with transparent bidding and online payment.', '{farmer,trader}', NULL, '{}', 'Farmers, traders and FPOs registered with an e-NAM mandi.', '{"Register on enam.gov.in or at the nearest e-NAM mandi","Bring produce to the mandi for quality assaying","Lot is listed for online bidding","Payment comes directly to your bank account"}', 'https://enam.gov.in'),
('Pradhan Mantri Ujjwala Yojana', 'PMUY', 'Women', 'Free LPG connection to women from poor households.', 'Free LPG connection with first refill and stove; subsidised refills.', '{}', NULL, '{}', 'Adult women from BPL households without an existing LPG connection.', '{"Visit the nearest LPG distributor or apply on pmuy.gov.in","Submit Aadhaar, ration card and bank details","Distributor verifies and installs the connection"}', 'https://www.pmuy.gov.in'),
('Mahatma Gandhi National Rural Employment Guarantee Act', 'MGNREGA', 'Employment', 'Guaranteed 100 days of wage work per rural household each year.', '100 days of paid unskilled work, wages paid to bank account within 15 days.', '{labourer,farmer}', NULL, '{}', 'Any adult member of a rural household willing to do unskilled manual work.', '{"Apply for a job card at the Gram Panchayat with photo and Aadhaar","Submit a written demand for work","Work is allotted within 15 days or unemployment allowance is paid"}', 'https://nrega.nic.in'),
('Sukanya Samriddhi Yojana', 'SSY', 'Women', 'High-interest savings scheme for the girl child.', 'Around 8% interest, tax-free, matures when the girl turns 21.', '{}', NULL, '{}', 'Parents or guardians of a girl child below 10 years. Maximum two accounts per family.', '{"Visit a post office or authorised bank","Submit girl''s birth certificate and guardian ID","Open with minimum Rs 250 and deposit up to Rs 1.5 lakh per year"}', 'https://www.indiapost.gov.in'),
('PM Vishwakarma', 'PM Vishwakarma', 'Employment', 'Support for traditional artisans and craftspeople.', 'Rs 15,000 toolkit incentive, skill training with stipend, collateral-free loan up to Rs 3 lakh at 5%.', '{artisan}', NULL, '{}', 'Artisans in 18 trades such as carpenter, blacksmith, potter, tailor, cobbler, weaver, aged 18+.', '{"Register at a CSC on pmvishwakarma.gov.in","Verification by Gram Panchayat and district committee","Receive PM Vishwakarma certificate and ID card","Enrol in training and apply for loan"}', 'https://pmvishwakarma.gov.in'),
('National Scholarship Portal – Post Matric Scholarship', 'NSP', 'Education', 'Scholarships for students from SC, ST, OBC and minority communities.', 'Tuition fee reimbursement and maintenance allowance for classes 11 to PhD.', '{student}', NULL, '{SC,ST,OBC,Minority}', 'Students from eligible categories with family income under Rs 2.5 lakh (varies by scheme).', '{"Register on scholarships.gov.in with Aadhaar and mobile","Fill academic, bank and income details","Upload caste and income certificates","Institute verifies and amount is credited to bank"}', 'https://scholarships.gov.in'),
('PM POSHAN (Mid-Day Meal)', 'PM POSHAN', 'Education', 'Free hot cooked meals in government and aided schools.', 'One nutritious meal every school day for children in classes 1-8 (and Balvatika).', '{student}', NULL, '{}', 'All children enrolled in government and government-aided schools.', '{"Enrol the child in the nearest government school","No separate application needed"}', 'https://pmposhan.education.gov.in'),
('Pradhan Mantri Kisan Maandhan Yojana', 'PM-KMY', 'Agriculture', 'Pension scheme for small and marginal farmers.', 'Rs 3,000 per month pension after age 60 with a small monthly contribution.', '{farmer}', 5, '{}', 'Small and marginal farmers aged 18-40 holding up to 2 hectares (about 5 acres).', '{"Visit the nearest CSC with Aadhaar and bank passbook","Choose contribution amount (Rs 55-200 per month)","Auto-debit set up from savings account"}', 'https://maandhan.in'),
('Pradhan Mantri Matru Vandana Yojana', 'PMMVY', 'Health', 'Cash incentive for pregnant and lactating mothers.', 'Rs 5,000 for the first child and Rs 6,000 for a second girl child, paid in instalments.', '{}', NULL, '{}', 'Pregnant women and lactating mothers (except those in regular government employment).', '{"Register at the Anganwadi centre or ASHA worker","Submit MCP card, Aadhaar and bank passbook","Instalments credited after check-ups and birth registration"}', 'https://pmmvy.wcd.gov.in'),
('Pradhan Mantri Krishi Sinchayee Yojana', 'PMKSY', 'Agriculture', 'Subsidy for micro-irrigation like drip and sprinkler systems.', '55% subsidy for small and marginal farmers and 45% for others on drip/sprinkler systems.', '{farmer}', NULL, '{}', 'All farmers with cultivable land and a water source.', '{"Apply at the district horticulture or agriculture office","Submit land records, Aadhaar and water source proof","Get a quotation from an empanelled supplier","Subsidy credited after installation inspection"}', 'https://pmksy.gov.in'),
('Stand-Up India', 'Stand-Up India', 'Employment', 'Bank loans for SC/ST and women entrepreneurs.', 'Loan from Rs 10 lakh to Rs 1 crore for a new greenfield enterprise.', '{entrepreneur}', NULL, '{SC,ST}', 'SC/ST or women entrepreneurs above 18 setting up a new business in manufacturing, services, trading or agri-allied sectors.', '{"Apply on standupmitra.in or at a bank branch","Submit business plan and identity documents","Bank appraises and sanctions the loan"}', 'https://www.standupmitra.in'),
('Jal Jeevan Mission', 'JJM', 'Housing', 'Tap water connection to every rural household.', 'Functional household tap connection with 55 litres per person per day.', '{}', NULL, '{}', 'All rural households. Implemented through the Gram Panchayat and Village Water and Sanitation Committee.', '{"Contact the Gram Panchayat or Village Water Committee","Household is included in the village action plan","Connection installed by the department"}', 'https://jaljeevanmission.gov.in');

-- Storage policies for product photos
CREATE POLICY "Public read product photos" ON storage.objects FOR SELECT USING (bucket_id = 'product-photos');
CREATE POLICY "Users upload own product photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users update own product photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own product photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-photos' AND (storage.foldername(name))[1] = auth.uid()::text);