import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const AuthDebug = () => {
  const { user, session } = useAuth();
  const [staffId, setStaffId] = useState<string | null>(null);
  const [staffData, setStaffData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchStaffId = async () => {
    setLoading(true);
    try {
      // Test the get_my_staff_id function
      const { data, error } = await supabase.rpc('get_my_staff_id');

      if (error) {
        console.error('Error calling get_my_staff_id:', error);
        setStaffId('ERROR: ' + error.message);
      } else {
        setStaffId(data || 'NULL');

        // If we have a staff ID, fetch the full staff record
        if (data) {
          const { data: staff, error: staffError } = await supabase
            .from('staff')
            .select('*')
            .eq('id', data)
            .single();

          if (staffError) {
            console.error('Error fetching staff:', staffError);
          } else {
            setStaffData(staff);
          }
        }
      }
    } catch (error: any) {
      console.error('Exception:', error);
      setStaffId('EXCEPTION: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchStaffId();
    }
  }, [user]);

  return (
    <div className="container mx-auto p-8 space-y-6">
      <h1 className="text-3xl font-bold">Auth Debug Panel</h1>

      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Authentication Status</h2>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Logged In:</span>
            <span className={user ? 'text-green-600' : 'text-red-600'}>
              {user ? '✅ Yes' : '❌ No'}
            </span>
          </div>

          {user && (
            <>
              <div className="flex items-start gap-2">
                <span className="font-semibold">User ID:</span>
                <code className="text-xs bg-gray-100 p-1 rounded">{user.id}</code>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold">Email:</span>
                <span>{user.email}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold">Session Valid:</span>
                <span className={session ? 'text-green-600' : 'text-red-600'}>
                  {session ? '✅ Yes' : '❌ No'}
                </span>
              </div>
            </>
          )}
        </div>
      </Card>

      {user && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Staff Record Link</h2>

          <div className="space-y-4">
            <div className="flex items-start gap-2">
              <span className="font-semibold">Staff ID from RPC:</span>
              {loading ? (
                <span className="text-gray-500">Loading...</span>
              ) : staffId ? (
                <code className="text-xs bg-gray-100 p-1 rounded">
                  {staffId}
                </code>
              ) : (
                <span className="text-red-600">Not fetched yet</span>
              )}
            </div>

            {staffData && (
              <>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Full Name:</span>
                  <span>{staffData.full_name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-semibold">Email:</span>
                  <span>{staffData.email}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-semibold">Status:</span>
                  <span className={staffData.active ? 'text-green-600' : 'text-red-600'}>
                    {staffData.active ? '✅ Active' : '❌ Inactive'}
                  </span>
                </div>

                <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                  <p className="text-green-900 font-semibold">✅ Everything is linked correctly!</p>
                  <p className="text-green-700 text-sm mt-1">
                    Your auth account is properly linked to your staff record.
                  </p>
                </div>
              </>
            )}

            {staffId && staffId.includes('ERROR') && (
              <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                <p className="text-red-900 font-semibold">❌ Error calling function</p>
                <p className="text-red-700 text-sm mt-1">{staffId}</p>
              </div>
            )}

            {staffId === 'NULL' && (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg">
                <p className="text-amber-900 font-semibold">⚠️ No staff record linked</p>
                <p className="text-amber-700 text-sm mt-1">
                  Your auth account is not linked to a staff record. Contact an administrator.
                </p>
              </div>
            )}

            <Button onClick={fetchStaffId} disabled={loading}>
              {loading ? 'Checking...' : 'Refresh Staff Link'}
            </Button>
          </div>
        </Card>
      )}

      {!user && (
        <Card className="p-6 bg-amber-50 border-amber-200">
          <p className="text-amber-900">
            You are not logged in. Please log in to view your staff link status.
          </p>
        </Card>
      )}
    </div>
  );
};

export default AuthDebug;
