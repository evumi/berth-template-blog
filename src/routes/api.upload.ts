import { createFileRoute } from '@tanstack/react-router';
import { upload } from '../server/upload';
export const Route=createFileRoute('/api/upload')({server:{handlers:{POST:({request})=>upload(request)}}});
