import Loading from "@/app/loading"
import ProfileHeader from "@/components/ProfileHeader"
import { Suspense } from "react"

interface ProfileProps{
  params: Promise<{
    username:string
  }>
}

const Profile = async ({ params }: ProfileProps) => {
  const {username} = await params
  console.log(username)
  return (
    <main className="mx-auto min-h-full w-full max-w-220 bg-background p-2 text-foreground md:p-4">
      <Suspense fallback={<Loading/>}>
        <ProfileHeader username={username}/>
      </Suspense>
    </main>
  )
}

export default Profile