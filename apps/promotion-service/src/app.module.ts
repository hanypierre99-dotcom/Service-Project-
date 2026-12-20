import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { PromotionsModule } from './promotions/promotions.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('PROMOTIONS_MONGODB_URI'),
        dbName: config.get<string>('PROMOTIONS_DB_NAME', 'PromotionsDB'),
      }),
    }),
    PromotionsModule,
  ],
})
export class AppModule {}