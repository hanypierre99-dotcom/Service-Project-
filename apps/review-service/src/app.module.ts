import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ReviewsModule } from './reviews/reviews.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('REVIEWS_MONGODB_URI'),
        dbName: config.get<string>('REVIEWS_DB_NAME', 'ReviewsDB'),
      }),
    }),
    ReviewsModule,
  ],
})
export class AppModule {}