🎓 StudentHub - Academic Resource & Discussion Platform
A full-stack web application for students to share study materials, discuss academic topics, and build a community. Built with React (Vite), TypeScript, and Supabase.

🚀 Features
1. 🔐 Authentication & User Profiles
Sign Up & Login: Secure email/password authentication via Supabase Auth.

Profile Management: Update bio, major, and upload profile pictures.

Protected Routes: Redirects unauthorized users to the login page.

2. 📚 Study Resource Sharing
Upload Resources: Share PDFs, DOCs, and images with title, description, and category.

Search & Filter: Find resources by keyword or subject category (Math, CS, Science, etc.).

Personal Collection: Save/Bookmark resources for quick access later.

Delete Control: Users can delete their own uploaded files.

3. 💬 Discussion Board (Q&A)
Ask Questions: Create discussion threads with titles and tags.

Answers: Post solutions to questions.

Voting System: Upvote/Downvote answers (One vote per person logic).

Accepted Solutions: Question authors can mark the best answer as the "Accepted Solution" (Toggle functionality).

Delete Control: Users can delete their own questions and answers.

🛠️ Tech Stack
Frontend: React 18, TypeScript, Vite

Styling: Tailwind CSS

Icons: Lucide React

Routing: React Router DOM

Backend / Database: Supabase (PostgreSQL + Auth + Storage)

⚙️ Setup Instructions
1. Clone the Repository
Bash

git clone https://github.com/your-username/student-hub.git
cd student-hub
2. Install Dependencies
Bash

npm install
3. Configure Supabase (Backend)
Create a new project at Supabase.com.

Go to the SQL Editor in your Supabase dashboard.

Copy and Run the "Master SQL Script" provided below (scroll down).

Go to Authentication > Providers > Email and disable "Confirm email" (for easier testing).

4. Environment Variables
Create a file named .env in the root folder and add your keys:

Code snippet

VITE_SUPABASE_URL=your_project_url_here
VITE_SUPABASE_ANON_KEY=your_anon_key_here
5. Run the Application
Bash

npm run dev
Open your browser to http://localhost:5173.

🗄️ Database Setup (Master SQL Script)
Run this entire script in the Supabase SQL Editor to set up all Tables, Security Policies, and Functions.

SQL

-- 1. PROFILES TABLE (Extends Auth)
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  major text,
  bio text,
  avatar_url text
);
alter table profiles enable row level security;
create policy "Public profiles" on profiles for select using (true);
create policy "User update own" on profiles for update using (auth.uid() = id);

-- 2. RESOURCES TABLE
create table resources (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  title text not null,
  description text,
  category text not null,
  file_url text not null,
  user_id uuid references profiles(id) not null
);
alter table resources enable row level security;
create policy "View resources" on resources for select using (true);
create policy "Insert resources" on resources for insert with check (auth.uid() = user_id);
create policy "Delete resources" on resources for delete using (auth.uid() = user_id);

-- 3. SAVED RESOURCES (Bookmarks)
create table saved_resources (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) not null,
  resource_id uuid references resources(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  unique(user_id, resource_id)
);
alter table saved_resources enable row level security;
create policy "Manage saved" on saved_resources for all using (auth.uid() = user_id);

-- 4. QUESTIONS TABLE
create table questions (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  title text not null,
  tags text[], 
  user_id uuid references profiles(id) not null
);
alter table questions enable row level security;
create policy "View questions" on questions for select using (true);
create policy "Insert questions" on questions for insert with check (auth.uid() = user_id);
create policy "Delete questions" on questions for delete using (auth.uid() = user_id);

-- 5. ANSWERS TABLE
create table answers (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  content text not null,
  question_id uuid references questions(id) on delete cascade not null,
  user_id uuid references profiles(id) not null,
  is_accepted boolean default false,
  upvotes int default 0,
  downvotes int default 0
);
alter table answers enable row level security;
create policy "View answers" on answers for select using (true);
create policy "Insert answers" on answers for insert with check (auth.uid() = user_id);
create policy "Delete answers" on answers for delete using (auth.uid() = user_id);
create policy "Update answers" on answers for update using (auth.uid() = user_id);

-- 6. ANSWER VOTES TABLE (One Person One Vote)
create table answer_votes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  answer_id uuid references answers(id) on delete cascade not null,
  vote_type text check (vote_type in ('up', 'down')),
  unique(user_id, answer_id)
);
alter table answer_votes enable row level security;
create policy "Manage votes" on answer_votes for all using (auth.uid() = user_id);

-- 7. STORAGE BUCKET SETUP (Run this separately if errors occur)
insert into storage.buckets (id, name, public) values ('study-materials', 'study-materials', true);

create policy "Public Access" on storage.objects for select using ( bucket_id = 'study-materials' );
create policy "Authenticated Uploads" on storage.objects for insert with check ( bucket_id = 'study-materials' and auth.role() = 'authenticated' );
create policy "User Delete" on storage.objects for delete using ( bucket_id = 'study-materials' and auth.uid()::text = (storage.foldername(name))[1] );

-- 8. FUNCTIONS & TRIGGERS

-- Auto-create Profile on Signup
create or replace function public.handle_new_user() returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- Handle Voting Logic (RPC)
create or replace function handle_vote(answer_id_input uuid, vote_type_input text)
returns void as $$
declare existing_vote text;
begin
  select vote_type into existing_vote from answer_votes where answer_id = answer_id_input and user_id = auth.uid();
  if existing_vote is null then
    insert into answer_votes (user_id, answer_id, vote_type) values (auth.uid(), answer_id_input, vote_type_input);
  elsif existing_vote = vote_type_input then
    delete from answer_votes where answer_id = answer_id_input and user_id = auth.uid();
  else
    update answer_votes set vote_type = vote_type_input where answer_id = answer_id_input and user_id = auth.uid();
  end if;
end;
$$ language plpgsql security definer;

-- Trigger to Update Answer Vote Counts
create or replace function update_answer_vote_counts() returns trigger as $$
begin
  update answers set 
    upvotes = (select count(*) from answer_votes where answer_id = new.answer_id and vote_type = 'up'),
    downvotes = (select count(*) from answer_votes where answer_id = new.answer_id and vote_type = 'down')
  where id = new.answer_id;
  return new;
end;
$$ language plpgsql security definer;
create trigger tr_update_vote_counts after insert or update on answer_votes for each row execute procedure update_answer_vote_counts();

create or replace function update_answer_vote_counts_delete() returns trigger as $$
begin
  update answers set 
    upvotes = (select count(*) from answer_votes where answer_id = old.answer_id and vote_type = 'up'),
    downvotes = (select count(*) from answer_votes where answer_id = old.answer_id and vote_type = 'down')
  where id = old.answer_id;
  return old;
end;
$$ language plpgsql security definer;
create trigger tr_update_vote_counts_delete after delete on answer_votes for each row execute procedure update_answer_vote_counts_delete();

-- Handle Mark as Solution (Toggle)
create or replace function mark_answer_accepted(question_id_input uuid, answer_id_input uuid)
returns void as $$
declare is_owner boolean; was_accepted boolean;
begin
  select (user_id = auth.uid()) into is_owner from questions where id = question_id_input;
  if is_owner is not true then raise exception 'Permission denied'; end if;
  select is_accepted into was_accepted from answers where id = answer_id_input;
  update answers set is_accepted = false where question_id = question_id_input;
  if was_accepted is false then
    update answers set is_accepted = true where id = answer_id_input;
  end if;
end;
$$ language plpgsql security definer;
📁 Project Structure
Plaintext

/src
  /components
     AvatarUpload.tsx    # For profile pictures
     Navbar.tsx          # Main navigation
     ProtectedRoute.tsx  # Auth guard
  /context
     AuthContext.tsx     # Global User State
  /lib
     supabase.ts         # Supabase Client Config
  /pages
     Login.tsx
     Register.tsx
     Profile.tsx
     Resources.tsx       # Feed + Search + Upload
     SavedCollection.tsx # Bookmarks
     Discussions.tsx     # Questions List
     QuestionDetail.tsx  # Answers + Voting
  App.tsx                # Routes
  main.tsx               # Entry Point