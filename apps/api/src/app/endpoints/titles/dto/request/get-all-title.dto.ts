import { PaginatedQueryDto } from "@app/dto/paginated-query.dto";
import { QueryWithFilterSortDto } from "@app/dto/query-with-filter-sort.dto";
import { IntersectionType } from "@nestjs/swagger";

export class GetAllTitleDto extends IntersectionType(PaginatedQueryDto, QueryWithFilterSortDto) {}
