import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function createTestUser() {
    try {
        const { data, error } = await supabase.auth.signUp({
            email: 'admin@app.local',
            password: 'infineon2024'
        });

        if (error) {
            if (error.message.includes('already registered')) {
                console.log('ℹ️  User already exists');
                console.log('Username: admin');
                console.log('Password: infineon2024');
                return;
            }
            console.error('Error creating user:', error);
            return;
        }

        console.log('✅ Test user created successfully!');
        console.log('Username: admin');
        console.log('Password: infineon2024');
        console.log('\nUser details:', data.user);
    } catch (err) {
        console.error('Error:', err);
    }
}

createTestUser();
